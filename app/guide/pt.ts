// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** The user guide in Portuguese. Its format: lib/guide.ts. The same sections, in the same order and shape, as the English one. */
export const guide = `
## O que é o Erevos {#about}

{~O Erevos é um cofre privado e um jeito privado de conversar, em um só app.|O Erevos Lite é o jeito privado de conversar do Erevos, e nada mais.} O que você diz{~ e o que você guarda} fica
criptografado no seu aparelho, e ninguém precisa do seu número de telefone, do seu e-mail ou de uma conta para achar você.

- **Converse:** mensagens, chamadas de voz e vídeo e grupos, criptografados de ponta a ponta. Por um servidor, pelo
  Nostr ou sem internet nenhuma, por celulares por perto ou por um rádio LoRa. Você escolhe quão visível é: SPEED,
  ANONYMOUS ou INVISIBLE, no topo de **Configurações**.
- **Guarde:** {~a Coleção guarda suas fotos, vídeos, músicas e arquivos, cada um criptografado com a própria chave, e a
  câmera do Erevos coloca o que fotografa direto nela, nunca na galeria do celular. Os **Cartões** dela guardam cartões de fidelidade com o código de barras, os dois lados de um documento de identidade, cartões de embarque e ingressos. }Uma segunda senha abre um espaço
  oculto, as conversas ocultas esperam atrás de um PIN e um botão de pânico apaga tudo de uma vez.
- **Decida:** um backup criptografado de tudo, numa pasta, no seu próprio servidor ou no Nextcloud. O servidor da LPHL,
  um seu ou nenhum: você escolhe, e pode mudar quando quiser. {~O seu próprio servidor Immich também pode aparecer na Coleção.}
- **Aparência:** os visuais da LPHL: Classic, Modernist e Nocturne, doze paletas e vidro como em lphl.nekten.eu.

{-O **Erevos+** é o mesmo app com mais: conversas com pessoas no Telegram, Messenger, Signal, Session, Matrix, XMPP
e Nostr, no Android 8.0 ou mais recente. Passe para ele, ou volte, em **Atualizações**: veja
[Erevos, Erevos+ ou Erevos Lite, e betas](#update-channel).}

> As mensagens são **criptografadas de ponta a ponta**, tanto por um servidor quanto por perto, mas nada foi auditado
> ainda por especialistas independentes. [O que está protegido hoje](#privacy) diz exatamente o que está e o que não está.

Este guia abre em **Guia de uso**, no menu da tela inicial (os três pontos no topo). A busca no topo dele encontra
qualquer palavra que esteja nele. O guia está em todos os idiomas do app, e aparece no que você escolheu, veja
[Idioma](#start).

### Quem o faz, e por quê

- **Quem:** Erevos, by azzinder: a mesma pessoa que fez o [Fasouli](https://github.com/azzinder/lphl-chrima-releases/releases/latest), um app privado para as suas finanças.
- **Onde:** não importa. O que importa é que o servidor e o app para o navegador são do próprio criador
  (lphl.nekten.eu).
- **Para quem:** para qualquer pessoa que queira falar com os seus sem dar um número de telefone, um e-mail ou uma
  conta: amigos, famílias, grupos, e quem vive onde a internet é cortada ou vigiada. E para quem, sem nada a esconder,
  quer manter o seu espaço pessoal privado, longe de olhares curiosos.
- **Por quê:** porque os apps conhecidos pedem um número de telefone, sabem quem fala com quem e param quando a
  internet cai. Porque os "termos de uso" de alguns deles não nos contemplam, e temos dúvidas sobre como protegem a
  nossa privacidade. Porque a outros faltam recursos de que precisamos. O Erevos não pede nada, e encontra um caminho
  pelo que houver: a internet, o Wi-Fi, o Bluetooth, um celular por perto.
- **Quem paga:** ninguém: sem anúncios, sem investidores, sem coleta de dados. Quem quiser pode ajudar com os custos de
  funcionamento, como o servidor: **Configurações** → **Geral** → **Apoiar o Erevos** tem as formas, Liberapay,
  PayPal, Monero e Bitcoin. Dar ou não dar não muda nada no app.
  **Por quê:** cada forma abre fora do Erevos, no navegador ou numa carteira, só quando tocada, então o próprio Erevos
  não envia nada e nunca sabe quem deu. O PayPal sabe quem dá; o Monero não mostra nem quem deu nem quanto; o Bitcoin
  não mostra nomes, mas o que o endereço recebeu é público.
- **Contato:** **Configurações** → **Geral** → **Contato** adiciona o criador como contato, e você escreve no próprio
  Erevos, com criptografia de ponta a ponta, sem número de telefone e sem e-mail.

### Feito com o código aberto de outros

O próprio Erevos é software livre, com a licença AGPL-3.0-or-later, veja [Licença](#licence), e é construído sobre o
trabalho de código aberto de outras pessoas. Estas são as partes principais, cada uma com os seus autores e a sua
licença:

- **Element Call** (Element; AGPL-3.0): as chamadas Matrix.
- **Arti, lyrebird, Snowflake e WebTunnel** (The Tor Project; Arti MIT ou Apache-2.0, lyrebird BSD-2-Clause, Snowflake
  BSD-3-Clause, WebTunnel MIT): o Tor dentro do app, e as pontes do Tor no Android.
- **vodozemac** (Matrix.org Foundation; Apache-2.0): a criptografia do Matrix.
- **OpenMLS** (OpenMLS Authors; MIT): os grupos criptografados.
- **Bibliotecas RustCrypto e dalek-cryptography** (os desenvolvedores delas; MIT ou Apache-2.0 no RustCrypto,
  BSD-3-Clause no dalek-cryptography): a criptografia em si.
- **React Native, Expo e react-native-webrtc** (Meta, 650 Industries e a comunidade React Native WebRTC; MIT): o app e as
  chamadas dele.
- **Electron** (Electron contributors; MIT): o app para computador.
- **Fontes Inter** (Rasmus Andersson e os Inter Project Authors; SIL Open Font License 1.1): as fontes do app.

A lista completa, cada pacote com a sua licença, está no arquivo \`CREDITS.md\` que vem com o código-fonte do {=Erevos}.

**Por quê:** porque quem os fez deu o seu trabalho livremente e pediu para ser nomeado, e porque você deve poder ver do
que o Erevos é feito.

Esta parte também abre em **Configurações** → **Geral** → **Sobre o Erevos**.

## Primeiros passos {#start}

O Erevos é baixado da página de versões dele, um arquivo para cada sistema: veja [Atualizações](#updates) para saber
onde, e como atualizá-lo. Ele roda no Android, num computador (Linux, macOS e Windows), no Sailfish OS e, pelo
navegador, num iPhone. Se você é novo nele, é só abri-lo: no primeiro início, como abaixo, o Erevos pega por conta
própria um lugar para as suas mensagens no servidor do LPHL, sem número de telefone, e-mail nem conta. Um convite de
alguém que já o usa, um código QR ou link, coloca você dentro na hora, com essa pessoa como contato (veja Convidar
alguém novo, em [Conversar por um servidor](#relay)).

Na primeiríssima vez que inicia, o Erevos se configura em poucos passos curtos, com um ponto para cada um, todos antes
de abrir o primeiro espaço: **Boas-vindas ao Erevos**, com o que você não entrega (nem número de telefone, nem e-mail,
nem nome de usuário, nem conta: você adiciona pessoas com um código QR ou um link) e um nome para seus contatos se você
quiser um, com o idioma no alto; depois **Escolha um tema**: **Sistema**, **Claro** ou **Escuro**, com a tela mudando ao tocar, e embaixo os visuais prontos de [Aparência](#appearance), ou o do Erevos{~; depois **O que você vai usar?**, os módulos (veja [Módulos](#modules)): o que você
desativa não roda de jeito nenhum. As conversas do Erevos, o Telefone, os SMS e a Coleção começam ativados}{+, as outras
redes, em **Outras redes**, desativadas}. Depois:

1. **Quão visível você é?**: as três escolhas de [Quão visível você é?](#direct), com SPEED já escolhida. Quando os
   passos terminam, o Erevos pega por conta própria um lugar para as suas mensagens no servidor do LPHL, sem convite e
   sem conta (veja **Um lugar aberto** em [Conversar por um servidor](#relay)), a menos que o convite com que o Erevos
   foi aberto traga um servidor próprio. **Outro servidor (para usuários avançados)**, abaixo das escolhas, escolhe em
   vez disso as outras formas de entrar, uma conta num servidor ou um servidor seu, cuja página abre quando os passos
   terminam; **Usar o servidor do LPHL** volta ao do LPHL.
2. **Não perca nada**: cada permissão que o Erevos pede, em cinco grupos conforme para que servem (Notificações,
   Chamadas, Mensagens, Em segundo plano, Lembretes), com quantas estão permitidas. **Permitir tudo** faz primeiro as
   perguntas que o Android faz no próprio Erevos{~, depois as do Erevos como app de telefone e como app de SMS}, e então
   abre cada tela das configurações do Android em sequência, quando você volta da anterior; **Continuar sem eles** as
   deixa para **Configurações** → **Geral** → **Permissões**. Num navegador, o passo tem o que o navegador pergunta,
   menos as notificações com o app web fechado, que passam pelo servidor: a tela inicial as oferece quando os passos
   terminam. O app para computador não tem esse passo.
3. **Mantenha seguro**: uma senha para o Erevos, digitada duas vezes, com um medidor e quatro dicas para uma mais forte,
   a impressão digital ou o rosto, e para onde vão os backups automáticos: **Neste aparelho**, numa pasta que você
   escolhe, **WebDAV** (Nextcloud, ownCloud e outros) ou, no Android, **Google Drive**, que primeiro diz o que o Google
   passa a saber, cada um configurado na tela de Backups que o **Pronto** abre (veja [Backups](#backup)).

A seta de voltar, ao lado do botão principal em cada passo depois do primeiro, e o botão de voltar do Android voltam um
passo, com tudo como você deixou, e nada disso é usado antes do **Pronto**, exceto as permissões{~, com o Erevos como
app de telefone e como app de SMS}, que o Android mantém a partir do momento em que você as concede. Então o primeiro
espaço abre já tão visível quanto você escolheu, bloqueado com a sua senha se você digitou uma, que ele não pede de
novo, e com a impressão digital ou o rosto ativado se você escolheu. A tela inicial diz **Tudo pronto**, com o seu nome,
e oferece **Está do meu lado** e **Está longe** para o seu primeiro contato, com o que um lugar gratuito no servidor do
LPHL pode fazer a cada dia e uma linha para uma permissão que ainda falta. Até o **Pronto**, o Erevos recomeça no passo
em que você parou, com o que você escolheu, menos a senha, que nunca é guardada: você a digita de novo. Aberto com um
convite, o Erevos o mostra quando os passos terminam.

- **O nome:** não é um nome de usuário: ninguém o procura, e ele não precisa ser único. Ele vai, criptografado, só para
  quem você adiciona, e **O meu nome**, em Configurações → Privacidade e segurança, o muda.
- **Mudar de outro celular:** no Android, **Trazer para cá**, ao lado de **Eu já tenho o {=Erevos} em outro celular** na
  primeira tela, pula o nome{~ e os módulos}, que o backup traz. O espaço abre, **Abrir Backups** o restaura (veja
  [Mudar para um celular novo](#new-phone)), e os passos seguem sem **Quão visível você é?**, que o backup também traz:
  as permissões, depois a impressão digital e para onde vão os backups automáticos, que ficam com cada celular; um
  bloqueio com senha que o backup trouxe aparece como ativado. **Ainda não tenho backup** diz como fazer um, e **Começar
  sem backup** começa como alguém novo.
- [~] **Num computador ou num navegador:** **Já tenho Erevos no meu celular** pula os passos e abre **Dispositivos
  conectados**.

A tela inicial é a lista das suas conversas, a que se moveu por último no topo. Cada uma mostra a imagem do contato, a
última mensagem com as marcas dela, quando chegou e quantas mensagens dele você ainda não leu. Um relógio ao lado
significa que as mensagens dela desaparecem. **Buscar conversas** encontra uma conversa pelo nome ou pela última
mensagem e, abaixo das conversas, as mensagens que contêm o que você digita, em todas as conversas do espaço: toque
numa para abrir a conversa dela naquele ponto. Numa conversa, os detalhes dela têm **Buscar nesta conversa**: ▲ e ▼
vão para o que ela encontrou antes e depois. As duas procuram só neste celular: no que ele guarda selado{~, e **Buscar
nesta conversa** também nos SMS que a conversa de um contato mostra}; as conversas ocultas só são buscadas de dentro
delas. Uma conversa longa abre nas últimas mensagens dela e desenha só as que estão perto da tela, para rolar com leveza por mais longa que seja: as anteriores, entre elas as importadas do Telegram ou
do WhatsApp, estão lá conforme você rola para cima;
ir para uma anterior (pela busca, por uma mensagem favorita ou pela mensagem que uma outra responde) leva você direto a ela.
Cada conversa abre na sua última mensagem, com a barra de mensagem embaixo: as conversas com contatos{~, os grupos e as
conversas de SMS| e os grupos}{+, e também as conversas de Matrix, XMPP e Nostr}. Com a tela rolada um pouco para cima, setas redondas
aparecem no canto inferior direito, em todas elas: a de cima vai para o início da conversa, a de baixo de volta para o
fim. Entre elas, se havia mensagens novas ao abrir a conversa, um tique duplo vai para a primeira delas, onde você
parou, enquanto essa mensagem não estiver à vista. A partir do início, as mensagens posteriores chegam sozinhas conforme você
rola para baixo; escrever uma mensagem, ou a seta de baixo, volta ao fim.

**Por quê:** uma conversa longa abre nas últimas mensagens para abrir na hora: desenhar tudo de uma vez seria lento,
sobretudo em celulares mais antigos. As conversas ocultas ficam fora da busca da tela inicial para que a tela inicial
pareça igual, quer um espaço tenha alguma ou não: as mensagens delas só podem ser lidas enquanto o PIN delas as mantém
abertas.

**Em cima e embaixo:** a tela inicial cumprimenta você conforme a hora, e dois cartões dizem o que espera: **Não
lidas**, quantas mensagens em quantas conversas (toque para ver só essas, e de novo para todas), e o próximo
**Lembrete** (toque para abrir a Conversa comigo, ou, se não houver, para escrever um). Embaixo deles, em Todas, suas
conversas fixadas são uma fileira de rostos, primeiro **Eu** (Conversa comigo); segure um rosto para as mesmas opções de
uma linha. Um rosto com algo novo tem o anel da cor de destaque e, no canto, quantos. No pé da tela, uma barra leva a **Mensagens**{~, **Chamadas**}, **Contatos**{~, **Coleção**} e
**Dispositivos**; as Configurações ficam no menu em cima. **Configurações** → **Aparência** → **Estilo e cores** →
**Movimento** desliga os **Efeitos de movimento**, que de qualquer forma ficam parados enquanto o celular pedir menos
movimento.
Deslize a linha de uma conversa para a esquerda para **Silenciar** e **Arquivar**. Com os efeitos de movimento, os cartões
e as linhas sobem um após o outro, as telas entram pela direita e o fundo fica mais suave quando a lista rola sobre ele. Numa conversa, as últimas mensagens
sobem, a que você envia vem da barra, os pontos de “digitando…” saltam, as barras de uma mensagem de voz se movem
enquanto toca, uma luz lenta gira em volta do microfone e os painéis sobem de baixo.
{~Num computador, ou numa janela do navegador com pelo menos 1000 pontos de largura, a barra fica à esquerda com
**Configurações** embaixo, e a conversa de um contato abre ao lado da lista em vez de por cima; a partir de 1280 pontos de largura, os **Detalhes** do
contato ficam ao lado da conversa. Arrasta a borda entre a lista e a conversa, ou entre a conversa e os detalhes, para deixar um mais largo ou mais estreito; o computador guarda-o, e um duplo clique na borda repõe-no. O botão no topo da barra deixa-a só com ícones, depois oculta-a exceto uma borda fina, e depois mostra-a inteira de novo. O botão no topo dos detalhes também os oculta exceto uma borda fina, cujo botão os traz de volta; tocar no nome também os traz de volta.}{~ Ali abre cada conversa, também grupos, e SMS}{+, e as conversas Matrix, XMPP e Nostr}{~; a sua seta de voltar fecha-a.}

**A aparência:** a saudação é grande e se funde na cor de destaque; se você deu seu nome, ela cumprimenta você pelo primeiro nome. Embaixo, dois blocos lado a lado: **Não lidas** com um pequeno anel iluminado e **Caminhos**, um ponto para cada caminho de saída, aceso enquanto funciona (toque para ver os Caminhos). Enquanto você compartilha onde está, uma pílula escura bem no alto diz isso; toque para ver com quem. Com vidro, os cartões são vidro profundo, com as bordas iluminadas de cima à esquerda; suas mensagens brilham no destaque e as dos outros são de vidro. A foto de um contato nos detalhes dele e numa chamada tem um halo de luz, que respira devagar durante a chamada enquanto os **Efeitos de movimento** estão ligados. Num celular com Android 12 ou mais novo o vidro é vidro de verdade: o que fica atrás da barra de baixo, da barra de mensagem, da barra de cima de uma conversa, dos cartões da tela inicial e de uma folha fica desfocado, como num navegador.

**Linhas, mensagens e +:** uma conversa com mensagens não lidas brilha suavemente na lista, com a última mensagem em negrito. Com os **Efeitos de movimento** ligados, uma que você arquiva deslizando se desfaz, e uma mensagem que você mantém pressionada se ergue da conversa: a conversa atrás escurece (e desfoca num navegador), as reações vêm por cima e o que você pode fazer por baixo, em vidro. O painel sob **+** também é de vidro, e enquanto uma foto ou um arquivo é preparado, a linha acima da barra conta quanto já está criptografado. **+** vira a barra de mensagem como uma carta, em torno da linha do meio horizontal, esmaecendo enquanto gira: o outro lado tem **✕** e, com o campo vazio, o próprio campo e acima blocos coloridos, quatro por fileira, cada um com seu nome: **Enviar mais tarde**, a câmera, uma foto (ou um vídeo), um arquivo, **Mensagem temporária**, o local, uma figurinha e um lembrete, que entram um após o outro. **✕** vira de volta; um toque no campo, ou ao lado dos blocos, traz o teclado na hora. O resto espera atrás de **Mais** sob os blocos: ele abre sob a barra o painel com o que a barra não tem, e **Menos** o fecha. Com algo digitado, **+** abre o painel inteiro. Os blocos do painel também são coloridos, cada um com a sua cor como os da barra, e vêm em grupos: primeiro as fotos e a câmera, depois os arquivos, o papel e os desenhos, e depois o lugar, a enquete, o contato, o cutucão e o lembrete.

**Uma cor para cada pessoa:** em um grupo, cada membro tem uma cor própria, tirada da chave dele, sempre a mesma: o nome dele e uma borda fina à esquerda das mensagens dele ficam nela, e também o anel em volta da foto na lista de membros. **Vista de leitura fácil** mantém a única cor clara. Para ver na hora quem disse o quê, dê uma cor ao balão inteiro de alguém: segure uma mensagem da pessoa e escolha **Cor para** e o nome dela, ou toque no ponto ao lado dela na lista de membros{+; também em grupos do Matrix e do XMPP, pela mensagem}. **Automático** desfaz. As palavras continuam fáceis de ler. Como **Fio**, como linhas ou em um estilo que brilha, só o nome e a borda ficam na cor. Ela fica guardada para aquele grupo neste aparelho, criptografada, e ninguém mais vê. Uma mensagem para a qual uma resposta, uma busca ou uma menção leva você acende na cor de quem a escreveu (as suas na cor de destaque), com um brilho suave enquanto os **Efeitos de movimento** estão ligados.

**Pastas:** segure uma conversa no início e toque em **Pastas…** para colocá-la numa pasta sua, ou criar uma nova com ela; uma conversa pode estar em mais de uma. Quando há uma pasta, aparecem botões sob os serviços: **Todas** e cada pasta com suas não lidas; um toque mostra só as conversas dela. Segure o botão de uma pasta para renomeá-la ou apagá-la; as conversas dela ficam como estão. As pastas ficam só neste dispositivo, com os outros dados do espaço{~, e os SMS têm suas próprias pastas}.

**Esboço:** em **+** numa conversa ou grupo, **Esboço** abre um quadrado branco para desenhar com o dedo, com algumas tintas e três espessuras, com **Desfazer** e **Apagar tudo** (Desfazer traz de volta o que Apagar tudo tirou; ao sair com um desenho feito, pergunta primeiro). **Enviar** transforma-o numa imagem e envia-o como uma foto, criptografado.

**Pesquisa com filtros:** toque na lupa no topo da tela inicial: a pesquisa abre num quadro e aparecem botões por baixo: **Fotos**, **Links**, **Mensagens de voz** e **Arquivos**, **Em qual conversa**, **De quem**, e até quando (**Hoje**, **Últimos 7 dias**, **Últimos 30 dias**, **Último ano**). Com um tipo escolhido não é preciso digitar: todas as mensagens desse tipo são encontradas. As palavras procuradas ficam destacadas em cada mensagem encontrada, as fotos encontradas aparecem em grade, e um toque abre a conversa nessa mensagem. A pesquisa é feita só neste dispositivo: nada dela vai para um servidor.

**Tópicos e respostas:** sob uma mensagem respondida, uma etiqueta diz quantas respostas tem o seu tópico, com os rostos de quem as escreveu; toque nela para abrir o tópico. Num tópico, **Para a mensagem ↑** volta à sua primeira mensagem na conversa inteira, e o campo diz **Responder no tópico…**. Numa mensagem que responde a outra, a ↑ ao lado da citação sobe até ela e a ilumina por um momento. Se você subiu enquanto chegam mensagens, a seta para baixo as conta: **↓ 3 mensagens novas**. Num grupo, duas pessoas digitando aparecem ambas, com seus rostos.

**Quando uma mensagem não segue:** se um texto não pode seguir nem esperar, as suas palavras voltam ao campo, e uma faixa suave sobre a barra de mensagem diz **Não enviado: o texto voltou ao campo**, com o motivo. **Tentar de novo** envia de novo; **Mudar o texto** leva você ao campo para corrigi-lo; **✕** esconde a faixa. Quando o servidor não responde durante algum tempo, uma faixa sobre a barra de uma conversa diz que pode escrever como sempre: os textos vão pelos caminhos que ainda os levam, e fotos, arquivos e mensagens de voz esperam aqui, criptografados, e seguem sozinhos assim que o servidor responder; ou, quando nada leva mensagens, que o que enviar espera aqui, criptografado. **✕** esconde até dizer outra coisa. Não nas conversas ocultas.

**Telas vazias:** uma conversa sem mensagens mostra o que guarda em um halo suave, com **Dizer olá 👋** para enviar uma primeira palavra com um toque; o início sem conversas tem **Adicionar um contato**.

**Os detalhes de um contato no celular:** sob o rosto, botões redondos: **Ligar**, **Vídeo**, **Silenciar**, **Buscar** e **Renomear** (toque no rosto para uma imagem). Abaixo, as abas **Fotos**, **Arquivos**, **Mensagens de voz** e **Links**, cada uma com quantos há, abrem as mídias da conversa nesse tipo.

**Mensagens de voz:** uma mensagem de voz mostra uma onda; toque na mensagem para ela tocar do início e, enquanto toca, toque ou deslize sobre a onda para ir a esse ponto. Sem tocar, segurar abre o menu dela e deslizar para o lado responde, como em qualquer mensagem. Enquanto toca, a velocidade ao lado passa por **1×**, **1.5×**, **2×** e volta, também para as seguintes enquanto a conversa está aberta. Escrita com **Em palavras** (só no celular, nunca enviada), suas palavras aparecem também embaixo enquanto a conversa fica aberta.

**Quem reagiu:** em um grupo, toque nas reações sob uma mensagem para ver quem reagiu, com **Todas** e uma aba por emoji com quantas, **Mais recentes primeiro** ou **Mais usadas primeiro**, e quando este celular soube (não para reações de antes desta atualização). Segurar a mensagem ainda abre seu menu.

**Fixadas e arquivadas:** segure qualquer conversa na tela inicial, de um contato{+ ou}{-{~,| ou}} de um grupo{-{~ ou de uma conversa de SMS}}{+, no Matrix, XMPP,
Nostr ou SMS}, para **Fixar no topo**, **Arquivar** e, no Android, **Silenciar esta conversa**. No máximo 10 conversas
ficam fixadas. Uma conversa arquivada sai da lista até chegar uma mensagem nova dela; toque em **Arquivadas** no topo
para ver o que você arquivou,{~ SMS também,} e toque de novo para voltar. As conversas ocultas têm suas próprias
conversas fixadas e arquivadas.

**Apagar mensagens:** a conversa de um contato ou de um grupo, segurada, também tem **Apagar mensagens**: as mensagens
dela somem, e o contato ou o grupo fica. Elas somem só deste celular, e o contato ou os membros ficam com as deles: para
apagar as de um contato também no celular dele, toque no nome da conversa e depois em **Apagar mensagens**, que pergunta
**Este celular** ou **Os dois celulares**; as conversas ocultas perguntam isso também pela lista. Uma conversa bloqueada
com um PIN só mostra isso quando está aberta.

- **A imagem** é desenhada a partir da chave do contato: a mesma chave dá sempre as mesmas cores e a mesma lua{+ (em tons
  de verde no Matrix)}, para você reconhecer uma conversa de relance sem nenhuma foto. Não é uma verificação da chave; o
  [número de segurança](#relay) é.
- **A linha do servidor**, sob a barra superior, diz se há um servidor definido e se a sua fila está pronta. Toque nela para configurar um.
- **A lupa** fica no topo{~, ao lado do botão de serviços,|} e permanece enquanto a lista rola. Ela abre a busca num quadro com seus filtros; **✕** ou Voltar a fecha e apaga o que você digitou. Ela também fecha sozinha: quando uma conversa encontrada ou qualquer outra tela abre por cima da tela inicial, quando você deixa o campo dela vazio, e quando o Erevos bloqueia.
- **Conversa comigo**, sempre a primeira nas conversas, com um alfinete, guarda as suas notas para você mesmo: veja
  Conversa comigo e lembretes abaixo.
- [+] **As conversas do Matrix**, depois que você entra no Matrix, ficam na lista com as outras, as mais recentes
  primeiro, cada uma marcada **Matrix**, e um convite aparece no topo. O chip **Matrix** mostra só elas, e ali
  **Adicionar um contato** começa uma conversa no Matrix: veja [Matrix](#matrix).
- [+] **As conversas do XMPP**, depois que você entra no XMPP, ficam na lista do mesmo jeito, cada uma marcada **XMPP**, e
  quem pede para adicionar você, ou um grupo que convida você, aparece no topo. O chip **XMPP** mostra só elas, e ali
  **Adicionar um contato** começa uma conversa no XMPP: veja [XMPP](#xmpp).
- [+] **As conversas Nostr**, quando o espaço tem uma chave Nostr, ficam na lista da mesma forma, cada uma marcada
  **Nostr**. O botão **Nostr** mostra só elas, com quantas mensagens não foram lidas, e ali **Adicionar um contato** abre a
  tela das conversas Nostr: veja [Conversas com outros apps Nostr](#nostr-chats).
- **Marcar tudo como lido**, no menu ⋮, lê de uma vez todas as conversas da parte da lista em que você está (todas as
  mensagens{~, SMS}{- ou Erevos}{+, Erevos, Matrix, XMPP ou Nostr}), inclusive as silenciadas e as bloqueadas com PIN, depois de perguntar.
  Cada uma é lida como se você a abrisse, então quem escreveu é avisado como naquele momento; os convites e as pessoas
  que pedem para adicionar você ficam até você responder.{+ As telas do Matrix, do XMPP e do Nostr o têm em **Conversas**
  para as suas próprias conversas.} As conversas ocultas ele nunca lê.
- [+] **O feed público**, quando o espaço tem uma chave Nostr ou está numa sala Matrix pública, é mais um botão,
  **Público**: um só feed, como no Amethyst, com as publicações públicas das pessoas que a sua chave Nostr segue e as
  mensagens das salas Matrix públicas em que você está, das mais recentes às mais antigas. Cada uma mostra quem a
  escreveu (um pequeno N ou M diz a rede), quando, suas palavras, suas fotos dentro da publicação e um cartão para o seu
  link. Com ambas ligadas, **Todas**, **Nostr** e **Matrix**, acima do feed, escolhem o que aparece, e **Fotos** escolhe
  como as fotos e os cartões são buscados. Sob uma publicação: responder, compartilhar de novo, curtir e compartilhar;
  sob uma mensagem Matrix: responder, reagir e compartilhar. **Nova publicação**, a caneta embaixo, escreve uma
  publicação pública, com até quatro fotos. Veja [Conversas com outros apps Nostr](#nostr-chats).
- **Adicionar um contato**, embaixo, pergunta onde está a outra pessoa, **Está do meu lado**, **Está longe** ou **Tenho o código
  dele**, e a adiciona; as linhas abaixo abrem o seu próprio link, os contatos bloqueados e as configurações do servidor.
  **Lembrar-me**, o botão do sino ao lado, escreve um lembrete para você.
- **{~O fone verde e a pessoa violeta|A pessoa violeta}** no topo, no Android, {~abrem **Telefone** e **Contatos** direto, nas cores dos
  ícones deles|abre **Contatos** direto, na cor do ícone dela} na tela inicial do celular. {~Eles não estão|Ela não está} também no menu dos três pontos.
- [~] **O botão de serviços**, abaixo da barra do topo, onde fica enquanto a lista rola, quando duas partes com mensagens estão ligadas em Módulos, diz qual parte
  da lista aparece (**Todos os serviços**, ou a escolhida), com os sinais dos serviços, as mensagens não lidas de
  todos e, em vermelho, um serviço que não está conectado agora. Toque nele para a janela **Serviços**: um cartão para
  cada parte ligada, mesmo sem conversa ainda, cada um com suas mensagens não lidas (99+ acima de 99) e um ponto,
  verde enquanto a rede dele está conectada, vermelho com **Sem conexão** quando não está. Um cartão mostra só aquela
  parte: **Todos** todas as conversas, **SMS** só os SMS (com as conversas cuja última mensagem foi um SMS; ali
  aparece se o Erevos ainda não é o app de SMS), **Erevos** só as conversas do Erevos, as de cada contato, o que quer
  que tenha chegado por último{+, e **Matrix**, **XMPP**, **Público** e **Nostr** as deles}. **Adicionar** abre Módulos,
  para ligar mais, e **Marcar tudo como lido** lê a parte mostrada. Toque e segure um cartão para movê-lo para antes
  ou depois ou ocultá-lo com **Ocultar**: um serviço oculto continua ligado, mas não avisa nem conta no número do ícone
  (o Telegram, cujas pastas podem aparecer no início, sim), e suas conversas saem também
  de **Todos** (a busca ainda as encontra), e fica no pé da janela, onde um toque o mostra de novo. Qualquer cartão segurado, também **Todos**, pode virar
  **Abre primeiro**: o Erevos abre nele pelo ícone, e em **Todos** enquanto nenhum for escolhido. Conversas e grupos
  em **Em silêncio** não contam, como no número no ícone do Erevos, e o que se digita na busca não muda os números.
  Abaixo do botão, sem busca, vêm primeiro as conversas com mensagens não lidas, em **Não lidas**, com **Marcar tudo
  como lido** ao lado, e depois as outras em **Recentes**.
- **O widget**, no Android: adicione o Erevos pelos widgets da tela inicial. {~Os cinco botões dele abrem **Telefone**,
  os **SMS**, as **Mensagens** do Erevos, **Contatos** e a **Câmera**, depois da senha como qualquer link (o Telefone sem ela, se você
  permitir). Sobre os três primeiros ele mostra quantas chamadas perdidas, SMS não lidos e mensagens novas há, nunca de
  quem nem o quê; com chamadas perdidas, **Telefone** abre em **Recentes**; a **Câmera** aparece enquanto a Coleção está ativada.|Os dois botões dele abrem as **Mensagens** do Erevos e
  **Contatos**, depois da senha como qualquer link. Sobre **Mensagens** ele mostra quantas mensagens novas há, nunca de
  quem nem o quê.} Um botão tocado de novo mostra a tela dele
  de novo, também depois de você ter escolhido outra aba ali. As palavras dele seguem o idioma do Erevos.
  **Configurações** → **Aparência** → **Widget** define a ordem dos botões dele, e o conjunto de ícones, as cores e a disposição.
- **Nota rápida**, um segundo widget no Android: uma linha com um lápis. Toque nela e, depois da sua senha, abre uma nota vazia da
  **Conversa comigo**, pronta para escrever. Na própria tela inicial não se escreve, e ele nunca mostra as suas notas
  nem quantas são. Ele usa os ícones e as cores do widget do Erevos.
- **O cadeado laranja** no topo bloqueia o Erevos na hora quando há uma senha definida, ou abre as configurações de
  bloqueio quando não há.
- **Os três pontos** abrem o resto:

| No menu | O que abre |
| --- | --- |
| **Novo grupo** | Uma conversa em grupo com os seus contatos. Veja [Conversas em grupo](#groups). |
| **Nova saída** | Fora sem internet: onde cada um está, SOS, textos curtos. Veja [Saídas](#outing). |
| **Grupos públicos** | Um grupo em que qualquer pessoa com o link pode pedir para entrar, com um dono e admins. Veja [Grupos públicos](#public-groups). |
| **Mensagens favoritas** | As mensagens que você favoritou, em todas as suas conversas. Veja O menu de uma mensagem, em Conversar por um servidor. |
| **Celulares por perto** | Os seus contatos por Bluetooth e Wi-Fi Aware, ou na mesma rede Wi-Fi, sem internet. Veja [Conversar com um celular por perto](#nearby). |
| **Guia de uso** | Este guia. |
| **Configurações · Settings** | A última linha, com uma engrenagem: tudo o que você pode configurar, em grupos, com uma busca. Veja Configurações abaixo. |

Dentro de uma conversa, o nome e a imagem dela ficam no topo com a forma como ela viaja: **Criptografada** (de ponta a
ponta), **Online**, **Por perto** enquanto o celular da pessoa está conectado ao seu pelo rádio, ou **digitando…**, com
um cronômetro quando as mensagens da conversa desaparecem. Ao lado deles, o bloco azul com uma câmera inicia uma
videochamada e o verde com um fone, uma chamada de voz. Toque no nome, ou em **⋯** depois deles (**⋮** no Android),
para os **Detalhes** da conversa: a imagem dela (toque nela para mudá-la), **Ligar**, **Vídeo**, **Renomear** e
**Imagem**, depois **Mensagens temporárias**, **Bloquear capturas de tela**, **Aparecer offline**, **Aparência da conversa**, o **Número de segurança**,
**Mover para conversas ocultas**, **Mover para outro espaço** e **Apagar mensagens**. **Pronto** os fecha.

**Mídia, links e arquivos**, nos detalhes abaixo de **Buscar nesta conversa**, lista o que a conversa guarda,
cada tipo na sua própria aba com quantos há: **Fotos** (numa grade), **Vídeos**, **Mensagens de voz**, **Música**,
**Arquivos** e **Links**, os mais novos primeiro sob os seus meses, também os importados do Telegram ou do
WhatsApp. Um toque abre uma foto ou um arquivo para ver ou salvar, toca um som ali mesmo, ou abre um link depois de
perguntar; segurado, cada um oferece **Mostrar na conversa**, que vai para a mensagem dele. Um que ainda não foi baixado
do servidor leva até ele na conversa, onde um toque o baixa. O calendário no topo vai para um dia: os dias que têm algo
daquele tipo ficam marcados. **Ir para um dia**, abaixo dele nos detalhes, faz o mesmo para a própria conversa: vai
para a primeira mensagem daquele dia.

**Por quê:** as listas são feitas neste celular a partir do que ele já guarda, então nenhum servidor fica sabendo o que
uma conversa contém; e só as fotos que estão na tela são lidas, como na conversa, então uma conversa com milhares delas
abre tão rápido quanto uma sem nenhuma.

[~] **Também no {+Matrix, XMPP, Nostr e }SMS:** {+uma conversa no Matrix, XMPP ou Nostr tem embaixo **Buscar nesta conversa**,
**Mídia, links e arquivos**, **Ir para um dia** e **Exportar conversa**, ao lado de **Notificações**, e }uma conversa
de SMS {+os }tem {-**Buscar nesta conversa**, **Mídia, links e arquivos**, **Ir para um dia** e **Exportar conversa** }primeiro no seu **⋮**. Eles olham só o que este celular guarda da conversa: {+as mensagens que uma
conversa do Matrix guarda (abaixo da busca, **Carregar mensagens anteriores** traz mais antigas do servidor dela, como
o topo da conversa faz), as de uma conversa do XMPP ou do Nostr, e }cada SMS e MMS da conversa no celular; ir para um
SMS mais antigo carrega a conversa até ele. Nada do que você digita na busca sai do celular. Fotos e arquivos aparecem
na lista, e um toque leva a cada um na conversa, onde um toque o traz do servidor dele como antes, então nenhum
servidor sabe quais você olhou; as imagens de um MMS aparecem na própria lista. **Exportar conversa** escreve a conversa
como para um contato, depois da mesma pergunta; a de um lugar oculto também, depois de a pergunta dizer que o arquivo
mostra que a conversa existe.

Uma boa primeira hora:

1. Abra **Configurações** → **Privacidade e segurança** → **Bloqueio e segunda senha** e defina uma senha, para que
   ninguém que pegue o celular possa abrir o Erevos.
2. Abra **Celulares por perto** no menu em dois celulares que estejam perto um do outro, e permita o que o Android
   pedir.
3. Adicionem um ao outro com **Adicionar um contato** → **Está do meu lado**, nos dois celulares, como em [Conversar com um
   celular por perto](#nearby), e enviem uma mensagem: ela vai por perto, criptografada de ponta a ponta, sem servidor e
   sem internet.
4. Para falar de mais longe, configure um servidor como em [Conversar por um servidor](#relay).

### Conversa comigo e lembretes

**Conversa comigo** fica sempre no topo das conversas, com um alfinete, em todos os espaços. É uma conversa sem mais
ninguém: escreva notas, links, fotos, arquivos e mensagens de voz para você mesmo, como em qualquer conversa. Ela não
vai para mais ninguém: fica criptografada no espaço, e vai só para os seus próprios dispositivos conectados,
criptografada de ponta a ponta, para que cada um tenha as mesmas notas e os mesmos lembretes (veja [Dispositivos
conectados](#devices)). Um backup leva tudo dela, notas, fotos, arquivos e mensagens de voz, como nas
conversas.

- **Um lembrete:** toque em **Lembrar-me** (o botão do sino ao lado de **Adicionar um contato**), escreva do que quer ser
  lembrado, escolha um horário (**Daqui a 1 hora**, **Hoje à noite 20:00**, **Amanhã 09:00**, ou qualquer dia, hora e
  minuto) e toque em **Lembrar-me**. Ele vai para a Conversa comigo, com um sino e o horário dele. Na conversa, **+** →
  **Lembrar-me**, ou segurar a seta de enviar, também dá um horário à nota que você escreve.
- **De fora:** o menu de uma mensagem tem **Lembrar-me** em qualquer conversa. Um arquivo de calendário (.ics) numa
  conversa tem **Adicionar aos lembretes**: mostra seus eventos, cada um com quando lembra (seu primeiro alarme, ou
  quando começa), para adicionar um a um ou com **Adicionar todos**; um que já passou não é oferecido. Palavras ou um
  arquivo de calendário compartilhados com o Erevos de outro app têm **Lembrar-me** ou **Adicionar aos lembretes** acima
  das conversas. Um arquivo de calendário é lido só no celular, nunca enviado a lugar nenhum. Um horário em outro fuso
  horário aparece no seu; se o celular não conhece o fuso, o evento avisa, para você conferir o horário, e ele só é
  adicionado com o próprio toque. Numa conversa, **+** → **Lembrete** envia ao contato um lembrete como arquivo de
  calendário: escreva o quê, escolha quando e toque em **Enviar**; só lembra se o contato o adicionar, no {=Erevos} ou no
  calendário dele.
- **No horário dele**, no Android, o celular mostra um aviso, **Reminder** (ou **3 reminders**) – "Open Chat with
  myself to read it", nunca o que ele diz, também com o Erevos fechado e bloqueado; tocado, abre a Conversa comigo,
  depois da senha. Até você abrir a conversa, o lembrete aparece na linha dela no topo das conversas, com uma
  contagem, e na conversa com uma borda colorida; visto ali, ele também sai do aviso. Num computador, no app web, ou
  com os avisos desativados, é ali que você o vê. Se **Horários exatos** não estiver permitido (**Configurações** →
  **Geral** → **Permissões**), o Android pode mostrá-lo alguns minutos atrasado.
- **Segurar uma nota** oferece **Copiar**, **Abrir** (uma foto ou um arquivo), **Lembrar-me**, ou **Mudar o lembrete**
  e **Sem lembrete**, **Mover para uma pasta** e **Mover para a lixeira**.
- **Como cartões ou como conversa:** suas notas aparecem como cartões em duas colunas, ou mais em uma tela larga: primeiro as
  fixadas, depois as mais recentes. Toque em um cartão e a nota se abre em uma página só dela, na cor dela, onde você marca as
  caixas, adiciona um item ou muda a cor, a pasta e o texto; uma mensagem de voz toca no próprio cartão. O botão ao lado da
  lupa transforma os cartões em conversa, uma nota abaixo da outra, e vice-versa. Cada dispositivo guarda a própria escolha.
- **Cor e fixar:** segure uma nota, ou abra-a, e escolha uma de sete cores. **Fixar** a mantém no topo. As duas coisas vão para
  seus dispositivos conectados.
- **A lixeira:** uma nota que você apaga vai para a lixeira, com **Desfazer** por alguns segundos, e é apagada de vez depois de 30
  dias. **⋯** → **Lixeira** mostra o que há nela e quantos dias faltam para cada uma: **Recuperar**, **Apagar agora** ou
  **Esvaziar a lixeira**. O que você apaga ali é apagado também nos seus dispositivos conectados. Um dispositivo com um Erevos
  mais antigo não tem lixeira: lá ela some na hora. Os eventos da Agenda não vão para lá.
- **Na tela de início** (Android): esta opção no menu de uma nota coloca só aquela nota na tela de início do celular, como
  widget, onde você marca as caixas sem abrir o Erevos. O Erevos pergunta antes: quem vê sua tela a lê, e o texto dela fica no
  celular sem criptografia, para o widget mostrá-lo. O que você marca ali entra na nota na próxima vez que o espaço dela estiver
  aberto. A nota continua ali também com outro espaço aberto. Bloqueada com um PIN, apagada ou tirada pelo menu dela, ela sai de lá na hora, e apagar tudo também a tira. Notas com
  PIN e notas de conversas ocultas nunca são oferecidas.
- **Pastas:** **⋯** → **Nova pasta** cria uma. Aparecem então abas acima das
  notas: **Todas**, e uma para cada pasta, que mostra só o que há nela; o que você escreve, envia ou grava enquanto
  uma pasta está escolhida vai para dentro dela. Uma nota fica no máximo em uma pasta: **Mover para uma pasta** a põe
  em outra, em uma nova ou em **Sem pasta**. Segurar a aba de uma pasta, ou tocar nela de novo, oferece **Renomear a
  pasta** e **Apagar a pasta**; as notas dela ficam, sem pasta. Uma nota vai para os seus dispositivos conectados com
  a sua pasta, e uma pasta renomeada ou apagada em um deles fica assim nos outros também; uma vazia fica no
  dispositivo onde foi criada.
- Cada espaço tem a sua própria Conversa comigo, e também cada posição de conversas ocultas, no topo da lista delas
  (veja [Conversas ocultas](#hidden)). Os lembretes de uma posição oculta aparecem ali assim que o PIN dela a abre; o
  celular os avisa no horário só enquanto **Receber quando fechadas** está ativado para aquela posição, no mesmo
  aviso. Um PIN novo para a posição, que a começa vazia, ou a posição removida, tira os lembretes dela do celular. As
  notas de uma posição oculta vão só para os dispositivos conectados a essa posição por conta própria, nunca para os
  do espaço (veja [Dispositivos conectados](#devices)).
- **De outro app:** um app do telefone pode pedir para guardar aqui uma nota, como o Fasouli para um pagamento que
  está chegando, com o seu lembrete. O Erevos abre a Conversa comigo depois da senha, no espaço que você abre, e
  pergunta antes **Guardar esta nota?**, com o texto e a hora; só **Adicionar** a guarda. Nada volta para o app. Para um pagamento agendado o lembrete volta, todo mês ou como o pagamento se repete: assim que você o vê, ele passa para a próxima vez.
- **Alterar uma nota:** **Editar** no menu de uma nota muda as palavras dela, também as de uma foto ou de um arquivo;
  depois ela diz **Editada** ao lado da hora, e a mudança vai para os seus dispositivos vinculados.
- **Listas e títulos:** **+** → **Lista** abre um campo maior para escrever uma nota, com botões em cima: ☐ uma caixa
  para marcar, • um item de lista, **H** um título, **B** negrito e *I* itálico. **Editar** abre o mesmo campo. Uma
  caixa é marcada, ou desmarcada, com um toque nela, na própria conversa; embaixo de uma lista diz quantas estão feitas.
  A nota é guardada como o Markdown a escreve (\`- [ ]\`, \`- \`, \`# \`), então continua legível em outros apps de notas.
- **Encontrar uma nota:** a lupa no topo encontra notas pelas palavras, ou pelo nome de uma foto ou de um arquivo, em
  todas as pastas. A pesquisa da tela inicial também as encontra, em **Notas**: ao tocar em uma, Conversa comigo abre
  nela, iluminada por um momento. As notas de um lugar de conversas ocultas só são encontradas na própria Conversa
  comigo dele, depois que o PIN o abre.
- **Guardar como nota:** palavras, uma foto ou um arquivo compartilhados com o Erevos de outro app têm **Guardar como
  nota** acima das conversas: vai para Conversa comigo como está, sem lembrete, e a conversa abre.
- **Um PIN só dela:** **Bloquear com um PIN** no menu de uma nota bloqueia as palavras dela com um PIN que só você
  sabe: a nota então mostra só **🔒 Nota bloqueada**, nenhuma pesquisa a encontra e nenhuma notificação a mostra; um
  toque, ou **Abrir**, pede o PIN. **Tirar o PIN** traz as palavras de volta. Uma nota com foto, arquivo ou mensagem de
  voz não é bloqueada. PINs errados contam junto com os das conversas bloqueadas com PIN, e depois de alguns a próxima
  tentativa espera. Um PIN esquecido não pode ser recuperado, e a nota não pode mais ser lida. Nos seus dispositivos
  vinculados ela continua bloqueada, com o mesmo PIN. Um Erevos de antes mostra uma nota bloqueada como vazia.
- **Versões anteriores:** cada mudança nas palavras de uma nota guarda as de antes, neste dispositivo, por 30 dias, no
  máximo 20 por nota: **Versões anteriores** no menu dela as mostra, e **Restaurar esta versão** traz uma de volta. Uma
  nota bloqueada com PIN não guarda nenhuma. As 5 mais recentes vão com a nota para os seus outros
  dispositivos, criptografadas; um dispositivo com um Erevos mais antigo guarda só as dele.
- **Alterada em dois dispositivos:** quando a mesma nota foi alterada em dois dos seus dispositivos vinculados antes de
  um saber do outro, as duas mudanças são unidas linha por linha, nos dois: uma caixa marcada no celular e uma linha
  adicionada no computador, por exemplo. Onde os dois mudaram as mesmas linhas, as duas versões ficam, uma depois da
  outra, e a nota diz **Duas versões mantidas** até você alterá-la. As palavras que cada um tinha estão entre as versões
  anteriores dela. **Comparar as duas versões**, no menu dela, mostra as duas lado a lado, marcadas as linhas que faltam à outra, e **Ficar com esta** fica com qualquer uma. Com mudanças demais para juntar, ou longa demais depois de juntar, nada é cortado: a versão do outro dispositivo continua sendo a nota, e a sua vira uma nota à parte logo depois. Uma nota bloqueada em um dispositivo continua bloqueada: o que outro mudou nela antes de saber do bloqueio se perde.
- **Joplin e Markdown:** **⋯** → **Trazer e salvar notas** traz notas de uma exportação do Joplin (.jex) ou de Markdown: um arquivo .md, ou
  um .zip deles em pastas, como o Joplin, o Obsidian e outros apps de notas os salvam. Cada uma entra na sua pasta, pela
  hora em que foi escrita, com suas fotos e arquivos; uma nota longa demais é dividida, nunca cortada. Uma barra mostra quanto já foi, com
  **Cancelar**: parado, nada desse arquivo fica. **⋯** → **Trazer e salvar notas** também salva
  as notas mostradas, todas ou a pasta escolhida, como .jex para o Joplin ou como .zip de Markdown, com suas fotos e
  arquivos, onde você escolher: lá o arquivo fica fora do Erevos, sem criptografia. Notas bloqueadas com PIN e mensagens
  de voz ficam no Erevos, e as notas das conversas ocultas não são salvas fora. Compatível com o Joplin, sem que ninguém
  do Joplin o tenha feito; nenhuma rede é usada. As fotos trazidas são limpas de onde, quando e com o que foram tiradas, como toda foto; um HEIC entra como arquivo.
- **Como página web:** **⋯** → **Trazer e salvar notas** → **Salvar como página web (.html)** escreve as notas mostradas, todas ou a pasta escolhida, em um
  arquivo com as fotos e os desenhos delas dentro, na ordem da Linha do tempo. Qualquer navegador abre, sem internet, e imprime.
  Antes avisa você: a página não tem criptografia e quem tiver o arquivo a lê. Notas bloqueadas com PIN, mensagens de
  voz, arquivos que não são fotos e eventos ficam no Erevos, e fotos de mais de 50 MB no total não cabem todas:
  o Erevos diz quantas ficaram. Não para as notas das conversas ocultas.
- **Desenho:** **+** → **Desenho** abre uma página branca para desenhar ou escrever com o dedo ou uma caneta: seis
  cores, quatro traços (o mais fino para escrever à mão), **Borracha** (um toque tira um traço inteiro), **Desfazer**,
  **Refazer** e **Apagar tudo**. **Guardar** guarda como uma nota que continua sendo desenho: um toque, ou **Desenhar
  por cima** no menu dela, abre para desenhar de novo, e **Texto do desenho** coloca palavras junto, que a busca
  encontra. Vai para seus aparelhos vinculados como uma nota, criptografado; desenhado de novo em dois antes de um saber
  do outro, o mais recente é mantido e o outro fica como uma nota própria ao lado. **Salvar como imagem** salva como PNG
  onde você escolher (não a partir de conversas ocultas), e para o Joplin ou Markdown vai como imagem. Nada lê a escrita
  à mão como texto: precisaria de um serviço de fora ou de um modelo grande. Um desenho não é bloqueado com PIN. Um
  Erevos de antes mostra só as palavras dele.

**Por quê:** um aviso aparece na tela bloqueada para quem estiver com o celular, então o que um lembrete diz fica
criptografado no espaço dele e o Android só fica sabendo o horário: o aviso não pode contar a ninguém o que você queria
lembrar, nem em que espaço ele está. E as notas não vão para ninguém além dos seus próprios dispositivos,
criptografadas de ponta a ponta entre eles como as suas conversas: o servidor só as carrega criptografadas.

- [~] **De outras conversas:** uma mensagem de uma conversa {+do Matrix, XMPP, Nostr ou }{-de }SMS também pode vir para cá, com um
  lembrete: **Lembrar-me** no menu dela.

### A Linha do tempo {#timeline}

**Linha do tempo**, no alto da Conversa comigo, mostra um ano das suas notas em uma página, mês a mês, na ordem em que
você as escreveu. Cada uma tem o seu dia, as primeiras palavras e a pasta; toque em uma para ir até ela em **Notas**.

- **O ano:** as setas vão para os outros anos que têm notas. As barras embaixo são os doze meses, mais altas onde
  você escreveu mais: toque em uma para ir até lá. Ao voltar de uma nota, a página está onde você a deixou.
- **Até três notas no topo do ano:** segure uma nota, aqui ou em **Notas**, e toque em **Destacar no topo de** seu ano. Ela
  ganha uma ★, aparece também acima dos meses e continua no seu lugar embaixo; **Tirar do topo de** seu ano desfaz isso.
  Isso fica criptografado com a nota: seus outros aparelhos vinculados mostram as mesmas, e a página da web que você salva também.
- **Uma pasta:** escolha uma na faixa acima e só aparecem as notas dela, também nas barras.
- **Uma nota fica no dia em que foi escrita**, mesmo que você a mude depois ou ela tenha lembrete; o que vem pela frente está
  na [Agenda](#agenda). Uma nota bloqueada com PIN mostra só que está bloqueada.

A Linha do tempo é desenhada no seu aparelho com as notas que você tem: não guarda nada próprio e não envia nada.

### A Agenda {#agenda}

A Conversa comigo tem três abas no alto: **Notas** e **Linha do tempo**, como acima, e **Agenda**, que mostra dia a dia o que vem pela frente.
Ela guarda os eventos que você escreve, as notas com lembrete e os compromissos combinados nas suas conversas. Tudo
fica criptografado no espaço, como as suas notas, e vai só para os seus próprios aparelhos vinculados.

- **Um evento:** **Novo evento** leva um título, um dia e um horário, ou **Dia inteiro**, um lugar, com que frequência se repete e
  quanto tempo antes você é lembrado. A notificação do celular só diz que há um lembrete, nunca o que ele diz.
- **Semana:** uma grade de dias e horas. Segure um evento por um momento e arraste para outra hora ou outro dia (com um mouse, é só
  arrastar); **Desfazer** o põe de volta. Toque em um lugar vazio para um novo evento ali. Um leitor de tela o move com as próprias ações.
- **Mês:** cada dia com o que tem: pontos no celular, nomes onde há espaço. Toque em um dia e os eventos dele aparecem embaixo do
  mês; **Novo evento** começa então nesse dia. As setas vão ao mês anterior ou ao seguinte, e **Hoje** volta.
- **3 dias:** a mesma grade com mais espaço para cada dia. Na próxima vez, a Agenda abre como você a deixou.
- **Um que se repete:** em **Repete**, a cada tantos dias, semanas, meses ou anos, nos dias da semana que você escolher ou, por
  exemplo, na terceira segunda-feira do mês. Pode terminar em um dia ou depois de algumas vezes. Se você mudar, arrastar ou apagar um, o Erevos pergunta
  se é só naquele dia ou **Todas as vezes**.
- **Copiar para outro dia**, dentro de um evento, cria mais um igual.
- **Apagado, com linha tracejada:** um horário proposto em uma conversa e ainda sem resposta. Um toque abre a conversa.
- **Os aniversários** dos seus contatos também aparecem, os do celular quando o Erevos pode ler os contatos dele; nas conversas ocultas, só os dos
  contatos guardados nelas. São desativados em **Outros calendários**.
- **Um compromisso com alguém:** em uma conversa ou grupo, **+** → **Compromisso** envia um horário para combinar. A outra
  pessoa responde **Sim**, **Não** ou **Outro horário**, e só com um sim ele fica nas duas Agendas. Se você arrastar um já combinado, o novo
  horário vai primeiro para ela: até ela dizer sim, vale o antigo. Qualquer um dos dois pode cancelar. Um {=Erevos} anterior
  o mostra como uma enquete.
- **Outros calendários** também aparecem aqui, cada um na sua cor, e são **só lidos**: o Erevos não escreve nada neles. No
  Android, os do celular (Google, Samsung e outros), depois que você permite, e em qualquer aparelho um pelo link (Proton
  e outros), consultado toda vez que a Agenda abre e, se a tela inicial tem o cartão da Agenda, também quando ela aparece, no máximo uma vez a cada meia hora e de novo quando o Erevos abre. Quem tem um link assim pode ler aquele calendário, e o
  servidor dele vê seu endereço de internet, a menos que vá pelo Tor. Os links ficam criptografados, só neste aparelho.
- **Enviar em uma conversa** envia um evento de outro calendário como um compromisso: título, horário e lugar, que você vê e
  pode mudar antes, nunca os convidados, notas ou links. Com **Enviar também as mudanças** ativado, como vem no começo, uma mudança de
  horário, título ou lugar também vai para a conversa assim que você abre o Erevos. Se o evento for apagado lá, ele pergunta antes se deve avisar.
- **Trazer eventos uma vez** copia os eventos do próximo ano de um arquivo de calendário (.ics) ou do celular, para mover e
  mudar como quiser. Trazidos de novo, nada vem em dobro.
- **As conversas ocultas** têm uma Agenda própria, dentro da própria Conversa comigo. Para um compromisso de lá,
  **Mostrar também na minha Agenda aberta**, desativado no começo, põe na aberta só **Ocupado**, ou um nome que você escrever, e o horário: nunca
  com quem, nem de onde vem. Isso quem abrir suas conversas vê. Quando muda um evento de outro
  calendário que você enviou de lá, o Erevos pergunta assim que você abre as conversas ocultas, e só envia a mudança se você tocar em
  **Sim, enviar**. O que ele guarda para isso fica dentro delas.

**Por quê:** um calendário conta muita coisa sobre uma pessoa, então o que você combina aqui não está em nenhum serviço de calendário: só nos seus
aparelhos e nos das pessoas com quem combinou.

### Navegar deslizando

- **Voltar:** deslize para a direita em qualquer lugar de uma tela para voltar, como faz a seta de voltar. Uma seta
  redonda sai pela esquerda; solte quando ela estiver inteira, ou deslize rápido, e você volta. Solte antes e você
  fica. Numa conversa, faz o mesmo que a seta de voltar dela: volta para a lista de conversas, ou sai das conversas
  ocultas, fechando-as. Nos **Detalhes** de uma conversa, fecha-os.
- **Abas:** deslize para a esquerda ou para a direita para ir à aba ao lado, como ao tocar no chip dela: {~**Todos**,
  **SMS**}{+,}{-{~ e}} {~**Erevos**}{+, **Matrix**, **XMPP** e **Nostr**}{~ na tela inicial (os ligados em Módulos), **Teclado**,
  **Recentes** e **Favoritos** no **Telefone**,} os filtros em **Contatos**, e os conjuntos de figurinhas.{~ Na tela
  inicial as partes são escolhidas na janela **Serviços**, pelo botão abaixo da barra do topo.}
- Numa tela com abas, deslizar só muda a aba, também sobre as linhas da lista dela, e antes da primeira ou depois da
  última aba não faz nada: volte dali com a seta de voltar.{~ Uma conversa de SMS é arquivada ou apagada segurando-a.}
- **Lida com um deslize:** na tela inicial, deslize para a direita uma conversa com mensagens não lidas, longe da borda
  esquerda da tela, e ela fica marcada como lida quando **Desfazer** some, como ao abri-la: o outro lado pode saber
  que você leu, e as mensagens temporárias começam. A partir da borda esquerda, o deslize continua mudando a aba. Uma conversa sem nada para ler, com o mesmo deslize, fica marcada **como não lida**, com um ponto, só neste dispositivo: o outro lado não sabe. Abrir pela lista, ou uma mensagem nova, tira o ponto; deslizar de novo também. Mantida pressionada, uma conversa oferece o mesmo como **Marcar como lida** ou **Marcar como não lido**.

### Configurações

**Configurações · Settings**, a última linha do menu (os três pontos), reúne tudo o que você pode configurar no Erevos,
em grupos, como fazem as configurações do próprio celular. Nos outros idiomas, aparece nesse idioma e em inglês, como
**Einstellungen · Settings**, para ser encontrada mesmo num idioma que você não sabe ler.

- **Buscar nas configurações,** no topo, encontra uma configuração pelo começo das palavras dela, com ou sem acentos,
  e mostra onde ela fica, como {~**Telefone e SMS › SMS**|**Privacidade e segurança › Conversas ocultas**}. Toque nela para abri-la.
- **Quão visível você é?** Abaixo da busca, três escolhas para quem vê o endereço de internet do seu celular:
  **SPEED**, **ANONYMOUS** e **INVISIBLE**. Abaixo de cada uma, um olho aberto marca quem vê o endereço; um olho
  riscado, com o nome riscado, quem não vê. **O que muda** abre a tela delas. Veja [Quão visível você é?](#direct).
- **Idioma · Language,** a linha de baixo, abre a lista de idiomas, veja Idioma abaixo.
- **Um grupo** abre a lista das configurações dele, e uma configuração abre a tela dela. Uma configuração com partes,
  como {~**SMS**|**Backups**}, lista essas partes, e cada parte abre sozinha. Uma explicação longa abaixo de um ajuste mostra a primeira frase, com **Mais** para o resto e **Menos** para recolher de novo.
- **Só aparece o que funciona aqui:** num computador, no Sailfish OS e no app web não há {~**Telefone e SMS**, |}Tor
  nem LoRa, e um grupo sem nada para configurar aqui não aparece.
- [~] **Só os módulos ativados:** as configurações de um módulo desativado, como {+**Matrix** ou }**Telefone e SMS**,
  também não aparecem: veja [Módulos](#modules).

| Grupo | O que há nele |
| --- | --- |
| **Geral** | **Idioma**, {~**Módulos**, |}**Atualizações**, **Dar o Erevos a um telefone próximo** (Android), **Novidades**, **Sobre o Erevos**, **Apoiar o Erevos** e **Permissões** (Android e o app web). Veja Idioma abaixo, {~[Módulos](#modules), |}[Atualizações](#updates) e [O Erevos para um telefone próximo](#give-app). |
| **Aparência** | **Estilo e cores** (acabamento, vidro, estilo, tema, cores e texto em áreas coloridas, com a prévia), **Papel de parede**, **Mensagens** (o formato dos balões), **Ícones do launcher** (Android), **Widget** (Android) e **Vibrar ao tocar** (Android). Veja [Aparência](#appearance). |
| **Notificações** | **Em segundo plano** (Android e o app de computador): receber e tocar enquanto o Erevos está fechado, e o aviso de mensagens; num computador, se o Erevos continua rodando com a janela fechada. **Notificações com o app fechado**: Web Push no app web, um app de UnifiedPush no Android. **Número no ícone**: quantas mensagens não foram lidas, no ícone do Erevos. Veja [Num iPhone](#iphone) e [Num computador](#desktop). |
| **Privacidade e segurança** | **Quão visível você é?** (SPEED, ANONYMOUS ou INVISIBLE: quem vê o seu endereço de internet, e como vão as chamadas), **Bloqueio e segunda senha** (bloquear ao abrir o Erevos, a senha, a privacidade da tela, impressão digital ou rosto, a segunda senha), **Conversas ocultas** (os PINs das 4 posições), **Ajuda de alguém de confiança** (quem pode pedir para tocar neste celular em uma chamada), **Botão de pânico** (com a senha de pânico), **Calculadora no lugar do Erevos** (Android, em Aparência), **Capturas de tela** (Android) e **Este app web** (só no app web). Veja [Quão visível você é?](#direct), [Bloqueio com senha](#lock), [Segunda senha](#second), [Conversas ocultas](#hidden) e [Botão de pânico](#panic). Veja também [Apagar-me de todos os lugares](#forget). |
| **Servidor e redes** | **Caminhos**, **Servidor** (abre **Adicionar um contato** com **Para usuários avançados** aberto), **Servidor de casa**, **Tor** (Android), **Nostr**{+,}{- e} **Rádio LoRa** (Android){+, **Matrix**, **XMPP** e **Conversas Nostr**}. Veja [Conversar por um servidor](#relay), [Servidor de casa](#home-relay), [Pelo Tor](#tor), [Pelo Nostr](#nostr){+,}{- e} [Por um rádio LoRa](#lora){+, [Matrix](#matrix), [XMPP](#xmpp) e [Conversas com outros apps Nostr](#nostr-chats)}. |
[~] | **Telefone e SMS** (Android) | **Telefone**, as configurações do app de telefone, as mesmas de **Telefone** → **Configurações**. **SMS**, em partes: **O Erevos como app de SMS**, **Descobrir o Erevos num número**, **SMS quando nada mais funciona**, **Nomes dos seus contatos**, **Arquivadas, Spam e Lixeira**, **Filtro de spam**, **Números bloqueados**, **Desfazer envio de SMS**, **Dois chips** (só com dois chips) e **Novo SMS**. Veja [Telefone](#phone) e [SMS](#sms). |
| **Dados e dispositivos** | **Backups**, **Partes do backup**, **Dispositivos conectados** e **Conversas importadas**. Veja [Backups](#backup), [Partes do backup com amigos](#backup-pieces), [Dispositivos conectados](#devices) e [Conversas importadas](#import). |
| **Para testes** | **Teste do servidor**, **Teste de rádio** (Android) e **Registro para testes**. Veja [As telas de teste](#tests). |

### Idioma

O Erevos está em inglês, grego, alemão, francês, espanhol, italiano, português e servo-croata. Na primeira vez que
abre, ele segue o idioma do celular se for um destes (um celular em sérvio, croata, bósnio ou montenegrino começa em
servo-croata), e fica em inglês nos outros casos. Para mudá-lo, abra o menu (os três pontos), toque em
**Configurações · Settings**, a última linha dele, e depois na primeira linha ali, **Idioma · Language**. Nos outros
idiomas, as duas aparecem nesse idioma e em inglês, como **Einstellungen · Settings** e **Sprache · Language**. Depois
toque no idioma, cada um com o nome na própria língua: **Ελληνικά**, **English**, **Deutsch**, **Español**,
**Français**, **Italiano**, **Português** ou **Srpskohrvatski**. O app inteiro muda na hora.

- **Este guia** também está em cada um desses idiomas, e chama os botões como o app os mostra no seu. Nos idiomas
  que não são o inglês nem o grego, uma palavra nova no app pode aparecer em inglês por um tempo, até ser
  traduzida.
- **Guardado no celular:** a escolha fica guardada neste celular, fora de todos os espaços, então a tela da senha
  também aparece nesse idioma, e todos os espaços abrem nele. Não é selada: quem estiver com o celular pode ver que
  idioma você escolheu.
- **Os avisos do Android** (uma chamada recebida, mensagens novas, o Erevos recebendo em segundo plano) ficam em grego
  quando o Erevos está em grego, e em inglês em todos os outros idiomas.

## Módulos {#modules}

O Erevos é feito de partes, seus módulos: o **Erevos** em si (as próprias conversas, grupos e chamadas, criptografados
de ponta a ponta, com as conversas ocultas), o **Telefone**{- e}{+,} os **SMS**{+ e as conversas com apps **Nostr**, **Matrix** e
**XMPP**}. A **Coleção** (suas fotos e arquivos, criptografados) também é um módulo. O Telefone e os SMS só existem no Android, a Coleção no Android, no app para computador, no app web e no Sailfish OS. Qualquer um pode ficar ativado, o próprio Erevos também, um ou
mais, pelo menos um: **Configurações** → **Geral** → **Módulos** ativa ou desativa cada um a qualquer momento.

No primeiro início, **O que você vai usar?** os escolhe, cada um com o que faz (veja [Primeiros passos](#start)). Depois
de uma atualização, todos os módulos continuam ativados, como antes, até você mudá-los.

- **Desativado:** um módulo desativado não inicia: nada dele roda, espera num servidor ou toca, então o Erevos fica
  mais leve, abre mais rápido e gasta menos bateria. Ele não aparece em lugar nenhum: nem na tela inicial, nem no menu,
  nem nas configurações, e os ícones do Telefone e dos SMS saem dos apps do celular. Um link, uma notificação ou o
  widget que ainda levem a ele dizem que está desativado, com **Abrir Módulos**.
- **Nada é apagado:** as conversas, os contatos, as contas e as configurações dele voltam quando ele é ativado de novo.
  Os contatos, o bloqueio por senha, os espaços, os backups e as Configurações estão sempre lá, seja o que for que
  esteja ativado.
- **Ativado de novo:** um módulo ativado inicia na hora, e **Permissões** mostra o que o Android deve permitir para
  ele, como no primeiro início.
- **Novo com uma atualização:** um módulo que chega com uma atualização, como a Coleção com a 7, fica ativado, também
  onde você escolheu os módulos antes de ele chegar, até você desativá-lo.
- **O Telefone ou os SMS desativados** enquanto o Erevos ainda é o app de telefone ou o app de SMS: o Android continua
  dando ao Erevos as chamadas ou os SMS, guardados como antes. **Abrir Apps padrão** escolhe outro app.
- **O Telefone sozinho:** sem nenhum módulo que traga mensagens, a tela inicial avisa, com **Telefone** e **Módulos**.
- [~] **Os SMS do celular num dispositivo conectado:** um computador ou um navegador não tem SMS próprios, então lá
  eles não são um interruptor. Enquanto o celular os envia, **Módulos** os mostra como do celular, e eles são
  desativados no celular: **Configurações** → **Telefone e SMS** → **SMS** → **Também nos meus dispositivos
  conectados**, veja [SMS](#sms).
- **Guardado no celular:** a escolha vale para este celular, igual em todos os espaços, e é guardada fora dos espaços,
  como os ícones, já que o Telefone pode abrir sem a senha.

**Por quê:** nem todo mundo quer tudo. Quem usa o {=Erevos} só como telefone, ou só para o Nostr, fica com um app que faz
só isso, e um celular que não espera em segundo plano mensagens que nunca chegam.

## Conversar com um celular por perto {#nearby}

Enquanto um espaço está aberto, em qualquer tela, o Erevos procura outros celulares com {=Erevos} ao redor, por Bluetooth
e, onde o celular tem, por Wi-Fi Aware, e na rede Wi-Fi em que está, celulares e computadores igualmente. Não é preciso
internet, chip nem rede Wi-Fi. Ele leva as mensagens aos seus contatos, criptografadas de ponta a ponta como as que
passam pelo servidor.

Só procura quando **Procurar celulares por perto** está ligado, em **Para usuários avançados** → **Perto, sem
internet**, em **Adicionar um contato**: fica desligado até você ligar, nos dois celulares, e até lá tudo vai pelo servidor. Só
**Está do meu lado**, em Adicionar um contato, procura sem ele, enquanto a página está aberta, para adicionar um contato.

1. Abra **Celulares por perto** no menu nos dois celulares. Na primeira vez, o Android pede para encontrar dispositivos
   por perto (no Android 12 e anteriores, também a localização); permita, ou os celulares não conseguem se encontrar.
2. Se vocês ainda não são contatos, adicionem um ao outro: nos dois celulares toque em **Adicionar um contato** e depois em
   **Está do meu lado**, e toque em **As mesmas · Conectar** assim que os dois mostrarem as mesmas imagens, como em [Conversar
   por um servidor](#relay). Sem servidor, cada celular dá só as suas chaves, e vocês só se alcançam por perto, até terem
   um.
3. Escolha o contato, digite na barra de mensagem embaixo e toque na seta de enviar. Assim que o celular da outra
   pessoa responde, o topo da conversa diz **Por perto**.

- **Enquanto um espaço está aberto:** as conexões começam quando um espaço abre, seja qual for a tela, e param quando
  outro espaço abre: bloqueado, o espaço continua atrás da tela da senha. Uma mensagem de perto aparece na tela inicial
  como uma que vem pelo servidor, e uma chamada também toca ali. No Android elas continuam com o Erevos em segundo plano,
  enquanto **Em segundo plano** está em **Receber e tocar**. Para poupar a bateria ali, ele procura celulares com menos
  frequência: o Wi-Fi Direct a cada dez minutos, o Wi-Fi Aware um minuto a cada cinco, e na mesma rede Wi-Fi ele ouve
  os outros vinte segundos a cada dois minutos. Assim, um celular por perto pode ser encontrado alguns minutos depois;
  as conexões que estão de pé continuam de pé, e assim que o Erevos aparece na tela ele volta a procurar com a mesma
  frequência de antes.
- **Alcance:** algumas dezenas de metros ao ar livre, menos através de paredes.
- **Wi-Fi Aware:** mais rápido, mas nem todo celular tem. O Bluetooth funciona em todos; por ele dois celulares se conectam mesmo quando só um vê o outro, um ou dois minutos depois. Para pará-lo, desative
  **Procurar com Wi-Fi Aware**, acima de **Encontrar Erevos na mesma rede Wi-Fi**.
- **A mesma rede Wi-Fi ou um hotspot:** celulares numa mesma rede Wi-Fi, ou no hotspot de um celular, se encontram e
  falam direto, mesmo quando essa rede não tem internet; o app de computador também. Se o Android perguntar se deve
  ficar numa rede Wi-Fi sem internet, fique. Qualquer pessoa nessa rede consegue saber que há um app Erevos ali, não
  de quem. O firewall de um computador precisa deixar entrar a porta 47905 (UDP e TCP). Para parar, desative
  **Encontrar Erevos na mesma rede Wi-Fi** em **Para usuários avançados** → **Perto, sem internet**, na tela **Adicionar
  um contato**.
- **Uma rede Wi-Fi própria (Android 10 e posteriores):** sem uma rede Wi-Fi em comum, dois celulares com {=Erevos} perto
  um do outro criam uma pequena rede Wi-Fi própria (Wi-Fi Direct) e falam por ela como na mesma rede Wi-Fi: mais rápido
  que o Bluetooth, e uma chamada passa por ela sem internet. Não pede nada; cada celular também continua na sua própria
  rede Wi-Fi onde puder. Qualquer pessoa por perto consegue saber que há um celular com {=Erevos} ali, e poderia entrar
  nessa pequena rede, recebendo só bytes selados. Precisa de **Encontrar Erevos na mesma rede Wi-Fi** ativado; para
  parar só ela, desative **Criar uma rede Wi-Fi com celulares por perto** abaixo dele. Fica desligado em todos os celulares até você ligar **Criar uma rede Wi-Fi com celulares por perto**: com isso, um estranho por perto poderia obter uma ligação de rede com o celular.
- **Num celular Samsung**, **Procurar com Wi-Fi Aware** e **Criar uma rede Wi-Fi com celulares por perto** ficam
  desativados até você ativá-los: enquanto um app os usa, a Samsung pede para desligar o compartilhamento dela. O
  Bluetooth e a mesma rede Wi-Fi funcionam sem eles.
- **Outros celulares por perto** recebem só bytes selados que não conseguem abrir, e só até o celular do seu contato
  ser conhecido: a partir daí, o que você envia vai só para ele. As mensagens de voz só vão para um contato que se sabe
  estar perto. Fotos e arquivos precisam do servidor.
- **Com um servidor também,** cada mensagem também vai por ele, então nada se perde se a conexão cair; a cópia que chega
  em segundo lugar não é mostrada de novo. Se o servidor não estiver acessível, a cópia por perto é a que vale.
- **Levadas por outros celulares:** quando o servidor não está acessível e o seu contato não está perto, os celulares com
  {=Erevos} por perto também pegam a sua mensagem, selada para o servidor do seu contato. Cada um a guarda, três dias no
  máximo, passa-a a no máximo mais dois celulares que encontrar, e a entrega a esse servidor pelo próprio servidor assim que
  puder; o seu faz o mesmo. Eles não conseguem lê-la, nem saber de quem é nem para quem: só veem o endereço do servidor.
  Ela fica quando o Erevos fecha, selada no celular. As suas ficam no seu espaço, e só vão enquanto ele está aberto.
  Levar mensagens de outros fica ativado a menos que você desative **Levar mensagens de outras pessoas** em **Para
  usuários avançados** → **Perto, sem internet**, na tela **Adicionar um contato**, e só para servidores na internet com TLS
  (wss://): um desconhecido por perto nunca faz o seu celular, ou o seu servidor, acessar um numa rede local ou no
  próprio celular. As suas próprias mensagens são levadas pelos celulares por perto que têm isso ativado.
- **Trazidas por outros celulares:** ao contrário, quando o seu celular não tem internet, um celular com {=Erevos} ao
  lado que tem internet, e leva para os outros, pega o que espera por você no seu servidor e entrega por perto. O Erevos
  pergunta uma vez sobre cada celular assim, também o de um contato, porque um desconhecido pode passar mensagens de
  um contato para parecer ele, e só enquanto está na frente: **Um celular perto de você tem internet. Ele deve trazer
  suas mensagens?** Esse celular fica sabendo de qual fila do seu servidor é sua e de quando você a lê; nunca do que
  dizem suas mensagens, que só o seu celular abre. Sabendo a fila, ele poderia pegar suas mensagens antes que cheguem
  a você, então assim que o seu celular tiver internet de novo ele passa sozinho para uma fila nova e avisa seus
  contatos sem alarde. Para as conversas ocultas pergunta à parte, e só enquanto estão na tela, porque aquele celular
  saberia que há uma segunda fila, e portanto que pode haver conversas ocultas. Nunca para um servidor alcançado só pelo
  Tor. O seu celular faz o mesmo pelos celulares ao lado enquanto **Levar mensagens de outras pessoas** está ligado,
  nunca enquanto vai pelo Tor, e de um servidor diferente do seu só depois do seu sim, avisado de que esse servidor então vê
  o endereço de internet do seu celular.

**Por quê:** um pacote não diz para quem é, então ninguém por perto consegue saber por ele de quem ele é. Até o celular
do seu contato responder numa conexão, o seu celular também não consegue saber qual dos celulares por perto é o dele:
então os pacotes curtos vão para todos eles, cada um os testa, e a partir do primeiro que abre, aquela conexão é a do
seu contato. Uma mensagem de voz, em pedaços maiores, espera por isso.

> Uma mensagem de perto só abre no espaço que tem esse contato. Uma para outro espaço deste celular espera na memória,
> seis horas no máximo, até esse espaço abrir. Uma para conversas ocultas só abre
> enquanto elas estão abertas, ou recebem fechadas, e até lá espera do mesmo jeito.

**Por quê:** as conexões por perto pertencem ao celular, não a um espaço, e nada nelas nomeia um: o que chega é testado
nas conversas do espaço que está aberto, e guardado por um tempo na memória para os outros, nunca gravado no celular.
As conversas ocultas também as usam, mas o que elas ouvem é delas: a conexão em que um contato oculto foi ouvido fica
separada da do espaço, só na memória e só enquanto essas conversas ocultas estão abertas ou recebem fechadas, então o
espaço nunca fica sabendo que um contato delas está por perto; e no ar as mensagens delas parecem as do espaço. Elas
nunca levam mensagens de outros, nunca são levadas por outros, e nunca vão por LoRa{~ nem por SMS}.

**Bluetooth que não dá para seguir:** o que seu celular emite por Bluetooth para os outros o acharem diz só que perto
há um celular com {=Erevos}, com um número aleatório que muda a cada nove a doze minutos, e no Android 8 e depois a partir
de um endereço que muda junto. Assim, quem escuta num lugar e depois em outro não consegue saber que é o mesmo celular,
pelo menos pelo Erevos. As conexões abertas continuam abertas. Celulares com um {=Erevos} mais antigo acham o seu, e o seu
acha eles, como antes.

**Descansar um pouco:** por 15 minutos ou uma hora o Erevos não procura nenhum celular por perto, o que poupa a bateria, e depois procura de novo
sozinho. **Bluetooth de longo alcance**, desativado no começo, alcança celulares mais distantes, mais devagar, enquanto o Erevos está na
tela; os dois celulares precisam dele ativado e de um Bluetooth capaz disso.

## Por um rádio LoRa {#lora}

Com um rádio LoRa Meshtastic conectado ao celular por Bluetooth ou por um cabo USB-C, o Erevos chega a outro Erevos com um rádio na mesma
malha, a quilômetros, sem internet: direto, ou pelos rádios Meshtastic que houver no caminho. Fica desativado a menos
que você configure um rádio, e só no Android.

1. Ligue o rádio perto do celular, ou conecte-o ao celular com um cabo USB-C, que também o alimenta. Pelo cabo nada é
   pareado: o Android pergunta se o Erevos pode usar o rádio; marque **Sempre**, senão ele pergunta de novo cada vez
   que o rádio reinicia. Se o app Meshtastic estiver conectado ao rádio, desconecte-o lá primeiro: um rádio se conecta
   a um app por vez.
2. Abra **Configurações** → **Servidor e redes** → **Rádio LoRa**, toque em **Encontrar meu rádio**, leia o que ele diz e
   toque no seu rádio quando ele aparecer. Um rádio ainda não pareado pede o PIN: ele aparece na tela do rádio, ou é
   123456.
3. Um rádio novo não tem **região**, e sem ela não transmite nada: escolha em **Configurações do rádio**, na mesma
   tela. O Erevos oferece primeiro a do fuso horário do celular: confira se é o país onde você está (EU_868 em toda a
   Europa). Quando o fuso horário e as configurações de idioma do celular indicam regiões diferentes, ele pergunta em
   que país você está e oferece as duas primeiro.
   Um rádio já definido para outra região que a do fuso horário do celular aparece assim, para você conferir.
4. O seu contato faz o mesmo com o dele, na mesma malha: a mesma região e o mesmo primeiro canal.
5. Escreva como sempre. Quando o servidor não está acessível e não há nenhum celular por perto, um texto vai por LoRa,
   e a linha abaixo da conversa diz isso. Quando o servidor a recebeu, mas o seu contato escreveu para você por LoRa
   na última hora, ela vai também por LoRa, pois ele pode estar sem internet.

- **Só texto, e devagar:** uma mensagem vai em pedaços de cerca de 220 bytes, cada um um ou dois segundos no ar, e a
  lei só permite a um rádio um certo tempo no ar (na UE, um décimo de cada hora). Por isso o LoRa só leva textos e
  apagamentos, e só quando nada mais os leva. Mensagens de voz, fotos e arquivos esperam na conversa, marcados
  **Aguardando**, e vão sozinhos assim que o servidor ou um celular por perto puder levá-los; as chamadas também precisam
  de um deles. A primeira mensagem para um contato demora mais, pois leva as chaves.
- **Marcas:** quando a sua mensagem chegou por LoRa, o {=Erevos} da outra pessoa avisa também por LoRa, então aparece
  **✓✓**; **Lida** chega com a próxima mensagem dela.
- **O que houve com ela:** toque e segure uma mensagem que foi por LoRa: o menu dela diz o que o seu rádio informou:
  está esperando no rádio, foi enviada, outro rádio a passou adiante, nenhum rádio a passou depois de três tentativas,
  ou não deu para enviá-la a tempo. Só o **✓✓** diz que chegou ao celular da pessoa.
- **Também por LoRa:** nos detalhes de uma conversa, enquanto o seu rádio estiver conectado, as suas mensagens para
  esse contato vão por LoRa além do servidor, para quem fica muito sem internet. Cada uma ocupa alguns segundos no ar. Se o seu rádio não estiver conectado quando uma sair, ela vai por LoRa assim que ele se conectar de novo.
- **Quando não vem confirmação:** um texto seu que foi pelo servidor, e para o qual não veio **✓✓** em dez minutos,
  vai sozinho também por LoRa enquanto o seu rádio está conectado, e mais uma vez aos trinta minutos, para qualquer
  contato; dos chats ocultos só enquanto estão abertos. No máximo dez textos por hora, os mais novos primeiro; o menu
  dele diz então que foi pelo servidor e por LoRa. O celular do contato mostra uma vez, pelo caminho que chegar
  primeiro.
- **Quando o rádio reinicia** com novas configurações, o que está esperando sai sozinho assim que ele se conecta de
  novo.
- **Peças de reserva, e textos longos compactados:** uma mensagem de duas peças ou mais vai com peças de reserva
  depois dela, uma para cada quatro, para que o {=Erevos} do seu contato refaça as peças perdidas no caminho, sem
  reenviar nada; elas ocupam um pouco mais de tempo no ar. Um texto longo vai compactado, menor e sem perder nada,
  para um contato cujo {=Erevos} lê mensagens compactadas, então ocupa menos peças, ou chega a caber; um curto vai como é.
- **Para todos os rádios ao alcance:** cada mensagem é ouvida por todos os rádios ao redor, e repassada pelos rádios
  Meshtastic, como o Meshtastic faz. Todo Erevos a testa; só o do seu contato a abre. Nada é levado para outros por
  LoRa, a não ser numa saída, veja [Saídas](#outing).
- **O nome dele e onde está:** os rádios Meshtastic anunciam de vez em quando o nome deles a todos os rádios ao
  alcance, e onde estão se tiverem GPS ou uma posição fixa, às claras. O Erevos impede o seu de fazer isso (**Em
  sigilo**): define a função dele como Client hidden, desliga o GPS e remove uma posição fixa. Ele ainda responde a um
  rádio que pergunta o nome dele, então dê a ele um nome que não diga nada sobre você, no app Meshtastic. **Anunciados
  a todos ao alcance** devolve a função e o GPS dele, depois de um aviso; uma posição fixa volta a ser definida no app
  Meshtastic. Se o rádio não mantiver as configurações, a tela do LoRa diz isso.
- **Ele continua conectado** enquanto o Erevos roda, e se conecta de novo sozinho quando o rádio volta ao alcance. Um rádio que não se conectou por uma hora passa a ser procurado a cada dez minutos, também em segundo plano, e na hora quando o Erevos vem para a frente ou a tela LoRa abre.
  **Desativar o LoRa** devolve ao rádio a função e o GPS dele, se estiver conectado, e depois o desconecta e o
  esquece. As conversas ocultas nunca vão por LoRa.
- **Configurações do rádio:** além da região, **Saltos** (quantas vezes os rádios podem repassar uma mensagem, 3 o
  comum), **Potência** (**Máxima permitida**, ou **Menor**, que poupa a bateria do rádio e é ouvida menos longe) e
  **Transmissão** (desativada, o rádio só escuta). Cada uma é explicada em palavras simples na tela. O rádio reinicia a
  cada mudança e se conecta de novo sozinho. Os canais dele continuam no app Meshtastic.
- **Por cabo:** conectam-se assim os rádios cujo USB é a própria porta serial, como o Heltec T114, o RAK4631 e as
  placas ESP32-S3; os outros se conectam por Bluetooth. Pelo cabo, nada da conexão passa pelo ar. Ao ligar
  um rádio, o Android oferece abrir o Erevos, na tela LoRa; pode oferecer também para outras placas dos mesmos
  fabricantes, onde basta **Cancelar**.
- **O GPS dele:** desligado, e ligado só durante uma saída, para que o rádio guarde onde você está se o seu celular
  ficar mudo. A um rádio sem GPS, como o Heltec T114, é o celular que diz onde você está durante a saída. Nos dois
  casos ele só diz isso no canal criptografado próprio da saída, aos membros dela, nunca no aberto.
- **Um repetidor no alto:** para um rádio reserva deixado num pico ou num terraço durante uma saída: ele repassa o que
  ouve, para que os outros alcancem mais longe, e só diz o nome dele, uma vez por semana. Ligue aqui, deixe-o lá com a
  bateria, e volte para **Desativado** depois.
- **O firmware do rádio:** para um Heltec T114 conectado por Bluetooth, **O firmware dele** diz a versão e oferece
  **Atualizar o rádio** quando há uma mais nova, testada com o Erevos (só no Android, nunca durante uma saída). Cada uma
  vem com uma nova versão do Erevos, que conhece o pacote dela: o Erevos o busca no servidor dele e o confere antes de
  enviar, então nenhum servidor poderia dar outro ao rádio. Ele solta o rádio enquanto isso, e se conecta de novo
  depois. Deixe o celular ao lado do rádio, os dois carregados. Se falhar, o rádio espera no bootloader: **Tentar de
  novo** envia de novo daqui, ou envie o firmware por cabo de um computador. Os outros rádios são atualizados no app
  Meshtastic ou em flasher.meshtastic.org.
  Enquanto nenhum firmware for testado com esta versão do Erevos, ele diz isso: não é uma falha.

**Por quê:** o que um rádio Meshtastic diz de si mesmo vai às claras, para qualquer um que esteja ouvindo a
quilômetros: o nome dele e onde está poderiam mostrar onde você está e ligar o rádio a você, então o Erevos o mantém em
sigilo a menos que você escolha o contrário. E como a lei só permite a um rádio um certo tempo no ar, o LoRa fica
reservado para os seus próprios textos, quando nada mais pode levá-los, nunca para o que outros celulares o fariam
levar.

> Um rádio LoRa é ouvido a quilômetros, e o sinal dele pode ser rastreado até onde ele está, em sigilo ou não. O que o
> Erevos envia continua criptografado de ponta a ponta, mas qualquer pessoa com um rádio consegue saber que o seu
> transmite, quando e quanto. Com **Anunciados a todos ao alcance**, qualquer pessoa com um rádio também pode ler o
> nome dele e onde ele está.

**Mesmas configurações dos outros:** dois rádios só se ouvem com as mesmas configurações. Na tela do LoRa, **Mostrar as minhas** ou **Copiar as minhas**
dá as suas aos outros como um código que começa com EREVOS-LORA, e **Cole aqui as deles** o compara com as suas e oferece
configurar seu rádio igual. Pergunta antes se a região muda. Quando uma mensagem não sai pelo LoRa, o Erevos
diz por quê, como o rádio disse.

## Onde você está, ao vivo {#live}

Numa conversa com um contato, **+** → **Localização** oferece **Ou compartilhe ao vivo** embaixo do lugar: por 15
minutos, uma hora, 8 horas, ou **Até eu parar**. O Erevos envia então por onde você vai a cada minuto, criptografado
de ponta a ponta, como vão as mensagens da conversa: pelo servidor, pelo Nostr ou por um celular por perto. Enquanto o
seu rádio LoRa está conectado e o contato foi ouvido por LoRa há pouco, vai também por LoRa, a cada cinco minutos, num
pacote pequeno próprio. No Android.

- **Enquanto vai:** aparece uma notificação, com **Parar**. Com **Até eu parar**, o Erevos pergunta uma vez por dia se
  deve continuar.
- **Na conversa:** um cartão embaixo das mensagens fixadas diz onde o outro está: a que distância e para que lado,
  quanto mais alto ou mais baixo, há quanto tempo, por qual caminho veio, e quanta bateria tem o rádio dele. **Mostrar
  no mapa** mostra num mapa guardado no celular (veja [Mapas sem internet](#maps)); sem mapa de lá, só os lugares, com
  o norte para cima.
- **Em um grupo:** em um grupo seu, não público, **+** → **Localização** → **Ou compartilhe ao vivo** compartilha para
  onde você vai com cada membro, a cada minuto, dentro das mensagens do grupo, com criptografia de ponta a ponta com a
  chave dele, nunca por LoRa. O cartão **Mapa do grupo** no topo mostra cada membro que compartilha a sua ali, a que
  distância, para que lado e há quanto tempo, e todos no mapa; ninguém aparece sem ter escolhido compartilhar. Sair do
  grupo para isso.
  Se alguém entrar enquanto você compartilha, você fica sabendo, com **Parar de compartilhar**. Um grupo de mais de 30
  outros não tem.
- **Quem vê onde estou:** em **Configurações** → **Privacidade e segurança**, diz com quem você compartilha e até
  quando, e tem **Parar tudo**. O botão de pânico para cada compartilhamento, em silêncio.
  Também mostra as saídas que veem onde você está: **Parar tudo** não as para, saia da saída, ou encerre-a se você a lidera, em **Saídas**.
- **As conversas ocultas** também compartilham ao vivo, só pelas próprias conversas enquanto estão abertas, nunca por
  LoRa; cada compartilhamento para, avisando o contato, quando elas fecham.

**Por quê:** um lugar enviado uma vez fica velho em um minuto quando você anda. Um ao vivo vai só para quem você
escolhe, só pelo tempo que você diz, criptografado de ponta a ponta, e a pergunta diária impede que um esquecido
continue para sempre.

> Com quem você compartilha vê por onde você vai, a cada minuto, até parar. Por LoRa, qualquer um com um rádio pode
> saber que o seu transmite, mas não o quê nem para quem.

## Saídas {#outing}

Para uma trilha, uma escalada ou um passeio de barco onde não há internet: cada um vê onde os outros estão, por rádios
LoRa e pelos celulares por perto, criptografado de ponta a ponta com a chave própria da saída. SOS, textos curtos, e
um aviso quando alguém se perde ou se afasta. No Android, melhor com um rádio LoRa cada um (veja [Por um rádio
LoRa](#lora)).

1. Antes de sair, enquanto há internet, abra **Configurações** → **Servidor e redes** → **Saídas** → **Nova saída**: o
   nome, por quanto tempo, quem vem (só os seus contatos), os mapas que ela usa (veja [Mapas sem internet](#maps)) e
   que distância é demais.
   Ou pelo menu da tela inicial, **Nova saída**. Enquanto a saída dura, ela fica fixada no topo das suas conversas, em
   vermelho quando se ouve um SOS ou o seu está indo; toque nela para abri-la.
   Ali aparecem no máximo duas; as demais numa linha que abre Saídas.
2. Cada um recebe o convite na hora, com a chave da saída, e toca em **Eu vou**. Quem não tem um dos mapas dela é
   avisado para baixá-lo.
   **Pronto para sair** ou **Ainda não está pronto** encabeça uma lista em cada celular: os mapas da saída (nunca pronto enquanto faltar um, ainda estiver chegando ou só em parte), onde você está (encontrado nos últimos 15 minutos), o rádio se houver um (conectado, região definida), quem está dentro e quando se teve notícia de alguém, **«Estou bem» com temporizador**, e um lembrete para carregar o celular e o rádio, cuja bateria o Erevos não consegue ler.
3. Lá fora, mantenha o seu rádio conectado. Onde você está vai por LoRa quando você se moveu uns 100 metros, no máximo a
   cada dois minutos, e a cada seis minutos quando você fica parado, para que os outros saibam que você está lá; pela
   internet a cada minuto, onde houver. A saída mostra cada membro, a que distância e para que lado, e no mapa.

- **SOS:** segure **SOS** por três segundos. Ele vai com onde você está, a cada meio minuto, depois a cada dois minutos,
  até alguém tocar em **Eu vi**, mesmo depois do fim da saída, um dia no máximo; aí a sua tela diz **Seu SOS foi
  visto**. Antes de o celular achar onde você está, ele vai sem isso, e os outros veem o último lugar que tinham de
  você. Ao lado está **Ligar para 112**. Os celulares dos outros tocam uma notificação como um alarme e vibram,
  bloqueados também, dizendo só que uma saída precisa deles.
- **SOS para todos:** enquanto o seu SOS vai, **SOS para todos com rádio Meshtastic** pergunta antes e depois envia sem
  criptografia pelo canal aberto dos rádios para quem tiver um rádio Meshtastic ao alcance: SOS, onde você está e a
  hora, nunca o seu nome, a cada 5 minutos até **Parar o SOS para todos**. Qualquer um pode ler e não dá para desfazer;
  não é um serviço de resgate, e talvez poucos ouçam. O que voltar por esse canal nesse meio-tempo aparece como de um
  rádio desconhecido, sem criptografia, que pode não ser verdade.
- **«Estou bem» com temporizador:** na saída, em **«Estou bem» com temporizador**, escolha **30 minutos**,
  **1 hora** ou **2 horas**, e toque em **Estou bem** antes que o tempo acabe. Dez minutos antes, uma
  notificação pergunta. Se você não disser, o seu celular avisa os outros sozinho, com onde você está, também por LoRa,
  e os celulares deles tocam como um alarme; ao seu lado veem que você não disse, e o seu último lugar está no mapa.
  Tocar em **Estou bem** depois avisa que você está bem. Só no seu celular; **Desativado** para.
- **O percurso:** enquanto uma saída dura, o seu celular guarda por onde andou, só o próprio percurso, criptografado no
  espaço e não enviado a lugar nenhum. Quando a saída termina, ou você sai dela, Saídas pergunta se deve mantê-lo:
  **Manter** o mantém, criptografado, em **Percursos mantidos**, onde **Mostrar** o desenha no mapa e **Apagar** o
  apaga; **Apagar** na pergunta o apaga na hora. Sem resposta em 7 dias, é apagado. Os percursos mantidos vão nos
  backups do espaço.
- **Mapas de celular para celular:** lá fora sem internet, um membro que tem os mapas da saída toca em **Dar os
  mapas** ao lado; os outros na mesma Wi-Fi, ou no hotspot desse celular, pegam sozinhos os mapas que lhes faltam, de
  celular para celular, sem servidor, criptografados de ponta a ponta com uma chave só para os membros da saída, e
  cada mapa é verificado antes de ser mantido. Um mapa que chegou assim é mantido para a saída, como um baixado para
  ela. **Parar de dar** para; também para quando a saída termina. No Android e no app de desktop.
- **Textos curtos:** até 160 bytes cada (em grego, cerca de 80 letras), com rápidos: **Estou bem**, **Me esperem**,
  **Estou voltando**, **Preciso de ajuda**, **Aqui**. O **Prontos?** do líder pergunta a todos, que respondem com um
  toque.
- **Perdido ou longe:** quem não é ouvido há mais de 15 minutos aparece **sem sinal há mais de 15 minutos**, quem está
  mais longe do que a saída permite **mais longe que o permitido**, com uma notificação. Quinze minutos antes do fim,
  cada um também recebe uma notificação. Ao lado de cada membro, **ouviu você há … minutos** diz quando o celular dele
  disse por último que ouviu o seu.
  Um celular que ainda não encontrou onde está diz mesmo assim, a cada poucos minutos, que está lá: aparece **ouvido,
  sem localização**, não perdido.
- **Tempo no ar:** a saída diz quanto do ar desta hora o seu rádio já usou. Passada a metade, os lugares vão com menos
  frequência; perto do fim, só vão lugares e SOS, e os textos esperam o ar liberar.
- **Perguntar ao rádio dele:** quando o celular de um membro fica mudo, **Perguntar ao rádio dele onde está** pergunta
  ao rádio dele no canal próprio da saída, depois que o celular dele disse qual rádio é o dele. Ele responde com onde o
  celular lhe disse por último, ou onde o GPS dele achou, aceito só se for mais recente do que veio do celular.
- **Este celular é a base:** um celular deixado onde há internet, com um rádio, leva a saída entre LoRa e internet, para
  que quem está em casa também veja. O celular de um membro com rádio também leva por LoRa o que chegou a ele por um
  celular por perto. Nada mais é levado. Os celulares da base e do líder guardam os últimos textos, os SOS ainda não
  vistos, as respostas e o tempo extra, por uma hora, no máximo 8, e reenviam por LoRa para um membro que volta a ser
  ouvido depois de 10 minutos de silêncio; nunca lugares antigos.
- **Para terminar:** o líder tem **Mais tempo**, que chega por LoRa também a quem está sem internet, e **Encerrar a
  saída para todos**; os outros, **Sair da saída**, e o líder fica sabendo. Onde você está deixa de ir então, e quando o
  tempo dela acaba. **Parar de compartilhar** na notificação da sua localização para o que vai às conversas; a saída
  ainda vê onde você está até você sair dela.

**Por quê:** longe da internet, um celular sozinho não consegue dizer onde está o dono. Um rádio LoRa alcança
quilômetros, e a chave própria da saída guarda o que ele diz para os membros dela.

> Qualquer um com um rádio pode saber que há rádios transmitindo, quando, quanto e mais ou menos de onde, mas não quem
> nem o quê. O celular deixado como base vê tudo da saída, como um membro.

## Mapas sem internet {#maps}

Um mapa guardado no celular mostra onde os seus contatos estão quando não há internet: na localização ao vivo e numa
saída. **Configurações** → **Servidor e redes** → **Mapas sem internet**, no app de um celular.

- **Para baixar:** os mapas que o servidor do Erevos oferece, feitos a partir do OpenStreetMap, com estradas, trilhas, rios, lugares e picos, os nomes no seu idioma onde o OpenStreetMap os tem.
  **Baixar** traz um em pedaços; se parar, **Baixar de novo** continua de onde parou. O que chega é conferido com a
  lista, e apagado se não for o mapa que a lista diz.
- **Novo mapa:** **Novo mapa** abre os continentes; escolha um, depois um país, depois uma de suas regiões, parando
  onde quiser, ou busque um país, uma região ou uma cidade e escolha quanto em volta. A busca é feita numa lista no
  celular, então o que você digita nunca sai dele. O servidor diz o tamanho do mapa em cada detalhe (**Cada rua e
  trilha**, **Estradas e vilas**, **Só estradas principais e cidades**), corta o que você escolher do mapa do mundo
  quando você pede, e o apaga uma hora depois de estar no seu celular, ou um dia depois de cortado. O servidor sabe
  qual lugar você escolhe, e quanto detalhe, assim que escolhe, mesmo que não o baixe; pelo Tor, não o seu endereço.
- **Só uma área:** **Só uma área** ao lado de um mapa o mostra a partir do servidor, um pedaço de cada vez: mova-o até
  a cruz estar onde você vai, escolha de **25 km** a **150 km** em volta, e **Quanto espaço ocupa** diz o tamanho;
  **Baixar** baixa e guarda só esse quadrado, com o nome que você der, não o país inteiro. O servidor vê qual área
  você baixa; pelo Tor não vê quem. Se for interrompido, recomeça.
- **Nos dados móveis** o Erevos pergunta antes, com o tamanho do mapa: **Baixar agora** ou **Esperar o Wi-Fi**.
- **Pelo Tor:** a lista e os mapas chegam pelo Tor, assim o servidor não vê o seu endereço de internet (veja [Pelo
  Tor](#tor)). Em ANONYMOUS e INVISIBLE, sempre.
- **No celular:** os mapas guardados e o espaço que ocupam; cada um pode ser apagado, e baixado de novo depois.
- **Guardados criptografados:** cada mapa e a lista deles ficam criptografados no celular, com uma chave no
  armazenamento seguro do próprio celular, não com a sua senha: quem consegue abrir o Erevos os vê, mas o que sobra
  deles no celular depois do botão de pânico nunca abre, porque ele apaga a chave primeiro. As conversas ocultas veem os
  mesmos mapas, e nunca baixam nem apagam nenhum.
- **Aparência do mapa:** **Habitual**, **Para caminhar** (as trilhas vermelhas e mais largas, e já de mais longe, os picos com a altitude mais cedo) ou **Cinza simples** (só cinzas, a água continua azul), para todos os mapas; também ao lado de um mapa que enche a tela. De perto, ruas e estradas têm o nome ao longo delas, e uma autoestrada sem nome, o número.
- **Relevo:** curvas de nível e encostas sombreadas, desenhadas no mapa. Em **Novo mapa**, sob os tamanhos, **Quanto espaço ocupa** pergunta o tamanho para o lugar escolhido, e **Baixar** o traz; ao lado de um mapa guardado, **Relevo** o pede para a área desse mapa. Fica à parte, na lista como **Relevo:** e o lugar, e é desenhado em todo mapa do lugar: linhas a cada 100 m, a cada 20 m de perto, com a altitude escrita em uma a cada cinco. O servidor o faz com as altitudes que o Mapterhorn reúne de fontes abertas, e sabe o lugar como num mapa novo; pelo Tor, não o seu endereço.
- **Onde não há:** embaixo de uma localização ao vivo, um mapa do grupo ou uma saída, **Encontrar um mapa** pede ao
  servidor a lista dele, só então, e oferece o menor mapa que tem o lugar, com o tamanho.
- **Para uma saída:** assim que você entra, os mapas que quem a lidera escolheu chegam sozinhos, alguns minutos depois,
  no Wi-Fi, até 200 MB no total; se não, a saída diz **Mapa: falta** com o tamanho, e **Baixar agora**. Esses são
  apagados um mês depois do fim da saída, a menos que você mesmo os tenha baixado.
- **No mapa:** arraste para mover, **+** e **−** para chegar mais perto ou mais longe. O crédito aos colaboradores do
  OpenStreetMap aparece nele.

**Por quê:** carregar um mapa da internet diz ao servidor dele para onde você olha. Um mapa no celular funciona sem
internet nenhuma, e os mapas são iguais para todos, então baixar um só diz que este celular o baixou. Um mapa cortado quando você pede diz ao servidor qual lugar você escolheu e quanto detalhe, e pelo Tor não o seu endereço.

## Conversar por um servidor {#relay}

O servidor guarda filas de mão única: cada celular tem a sua própria fila, e quem tem o **link
de contato** dele pode deixar mensagens nela. O servidor não guarda contas, nomes nem números de telefone, e não consegue
ler as mensagens: elas são criptografadas de ponta a ponta, e só os dois celulares têm as chaves. Cada celular pode usar
um servidor próprio: uma mensagem para um contato em outro servidor é selada para o servidor dele e entregue ao seu, que a
repassa, então o servidor dele nunca vê o endereço do seu celular. Um celular sem servidor ganha um lugar no servidor do
contato, veja **Sem servidor próprio** abaixo.

**Por quê:** com filas e sem contas, nenhum servidor guarda uma lista de quem conhece quem, e ninguém precisa do seu
número de telefone ou e-mail para chegar até você: quem tem o seu link de contato pode escrever na sua fila, e só você
a lê.

1. Na tela inicial, toque em **Adicionar um contato**. Enquanto algo estiver faltando, no topo **Como você se conecta agora**
   diz em palavras simples como os seus contatos chegam até você: pelo seu servidor, pelo Nostr sem servidor, ou só por
   perto; quando tudo funciona, ele não aparece. Com um servidor, um campo bem no topo encontra um contato pelo nome ou
   adiciona um link colado nele. Depois vem uma pergunta, **Como você quer se conectar com alguém?**, e cada resposta abre uma
   página própria: **Está do meu lado**, **Está longe** e **Tenho o código dele**, como de 4 a 6 abaixo. As duas primeiras são as grandes; **Tenho o código dele** abre a partir de **Cole aqui**, na linha **Deram a você um código ou um link?** abaixo delas, e a forma de conectar, a criptografia e as rotas são escolhidas sozinhas. Três botões pequenos
   embaixo abrem o resto: **Meu link**, **Contatos bloqueados** e **Para usuários avançados**, onde ficam as
   configurações do próprio servidor, e um celular que ainda não tem servidor tem mais um, **Não tenho convite**, que abre a
   mesma página; **Configurações** → **Servidor e redes** → **Servidor** abre Adicionar um contato com elas abertas.
2. Em **Para usuários avançados**, digite o **Endereço do servidor**: \`ws://<endereço do computador>:7879\` para um servidor
   na sua própria rede, ou \`wss://relay.example.org\` para um na internet. Adicione o **Token** se o servidor pedir um.
3. O Erevos cria a sua fila nele sozinho, alguns segundos depois, e diz **Fila no servidor criada**: tudo funciona, textos, fotos, mensagens de voz,
   chamadas e grupos, e **Como você se conecta agora** some, pois não falta nada. Se não conseguir, o aviso diz o porquê; **Criar minha fila no servidor**, sob o endereço, tenta de novo.
4. **Está do meu lado**, para alguém que está perto de você: nos dois celulares, toquem em **Adicionar um contato** e depois em
   **Está do meu lado**. Os dois celulares se encontram sozinhos, por Bluetooth ou pela rede Wi-Fi que compartilham, e cada
   um mostra **Um celular foi encontrado** com seis imagens. Olhem as duas telas: quando as imagens são as mesmas, na
   mesma ordem, cada um toca em **As mesmas · Conectar**, e vocês são contatos, sem servidor, sem internet e sem digitar nada.
   **Não são as mesmas** deixa aquele celular de lado. As imagens vêm de uma chave que os dois celulares criam entre si,
   então um celular que ficasse no meio mostraria outras a cada um; cada celular dá o seu link de contato só depois
   que o dono diz sim, criptografado com essa chave. A página procura celulares só enquanto está aberta, mesmo com
   **Procurar celulares por perto** desligado, que continua desligado; nas conversas ocultas e no app web nada
   procura. Em **Se não for encontrado** a página tem as outras formas para alguém que está perto de você: um código
   QR para a câmera da pessoa, que é um convite onde o seu servidor deixa este celular convidar, e senão o seu link de
   contato; **Mostrar um código de 8 dígitos**, que a outra pessoa digita como em 6; **Ler o da outra pessoa** e
   **Digitar o código dele**, para o dela; e, no Android, **Sem {=Erevos} no celular dele?**, que entrega o próprio app.
   O código QR ali aparece pequeno; um toque o mostra grande.
   Cada celular mostra, no lugar de **Um celular foi encontrado**, o nome que a outra pessoa se deu, e com vários
   celulares ao seu lado **Quem está ao seu lado?** os lista primeiro: um celular diz o seu nome, criptografado, só
   aos celulares ao lado que estão com esta página aberta, e um nome não prova nada, as imagens sim. Um contato
   adicionado pelas imagens está **Verificado** desde o início, e **Vocês estão conectados** diz isso; adicionado de
   outro jeito diz **Adicionado**, e os detalhes da conversa dizem **Adicionado · ainda não verificado** em **Número
   de segurança** até você conferi-lo pessoalmente.
   A conversa com alguém adicionado assim pergunta uma vez, acima das mensagens, **É mesmo …?**: **Verificar agora** abre o número de segurança e o código para fotografar, **Agora não** tira a pergunta de vez. Se depois de um tempo nenhum celular aparecer, **O outro telefone
   não foi encontrado** diz o que provavelmente está errado, com **Procurar de novo** e **Conectar com um código QR**.
5. **Está longe**, para alguém que não está com você: a página cria um convite, um link para uma pessoa, dentro de uma
   mensagem pronta para enviar. Toque em **Enviar convite** e escolha o app pelo qual ela vai (num navegador e num
   computador, **Copiar o convite**), ou em **O código QR do convite** para mostrá-lo como código. A pessoa toca no
   link: com o {=Erevos} no celular dela ele abre ali, e sem ele o link mostra antes onde obtê-lo. O celular dela então
   entra no seu servidor com acesso próprio, sem digitar nada, e vocês são contatos. A página diz em que ponto está, **O
   convite está pronto**, **Aguardando a pessoa abrir**, **Vocês estão conectados**, e enquanto isso você pode sair
   dela: assim que o celular dela entra, ela aparece nas suas conversas. Mais sobre convites em Convidar alguém novo,
   mais abaixo. Onde este celular não pode criar um convite, ainda sem servidor, nas conversas ocultas ou num computador
   vinculado, a página dá no lugar o seu link de contato para enviar: a pessoa o abre no {=Erevos}, ou o cola em **Tenho
   o código dele**. Na página, o link na mensagem aparece curto, sem o meio; o que é enviado, copiado ou mostrado como
   código QR é sempre o link inteiro. Abaixo, **Vocês estão em uma chamada agora?** tem **Mostrar um código de 8
   dígitos**: diga os dígitos na chamada, a pessoa os digita como no item 6, e vocês viram contatos na hora, sem enviar
   convite. Os dois precisam do {=Erevos} aberto e de internet, e você fica nesta página até a pessoa digitar os dígitos.
6. **Tenho o código dele**, para o que a outra pessoa deu a você. Digite os 8 dígitos que o celular dela mostra em
   **Está do meu lado** ou em **Está longe** → **Mostrar um código de 8 dígitos**, ao seu lado ou ditos numa ligação: então cada celular tem o
   outro como contato. O código em si nunca sai dos celulares: eles provam um ao outro que o conhecem, e os links de
   contato vão criptografados com uma chave que só o mesmo código dá. Eles se encontram em servidores públicos do Nostr,
   que não veem nem o código nem os links, e quem tenta adivinhar tem 3 tentativas antes de o código fechar. Um código
   vale 10 minutos. Abaixo dos dígitos, cole o link de contato ou o convite dela no campo e toque em **Adicionar**, ou
   toque em **Ler o código QR da outra pessoa** e tire uma foto do código QR na tela dela, ou em **De uma foto do
   código QR da outra pessoa** para uma captura de tela ou uma foto dele que ela tenha enviado. O Erevos o lê e a
   adiciona na hora. Num computador, no Sailfish OS e no app web, **Ler o código QR da outra pessoa** pede uma foto
   dele; num iPhone ele também oferece a câmera. No Android ele abre o leitor do próprio Erevos: mantenha o código dentro do quadro e ele é lido assim que aparece, sem tirar foto nem abrir a câmera de outro app; o botão da luz ajuda no escuro. O mesmo leitor abre onde quer que o Erevos peça para ler ou fotografar um código QR com a câmera. Você também pode pôr **Ler QR** entre as configurações rápidas do celular: ele abre o leitor na hora, e o que ele lê vai só para onde você mandar, para Conversa comigo ou para um dos seus contatos do {=Erevos}, nunca para outro app; um link erevos://scan também o abre. No Android, o código de uma rede Wi-Fi oferece **Conectar a esta rede Wi-Fi**, a partir do Android 11: a própria tela do Android pergunta antes de adicioná-la, e o Erevos não guarda nada dela; um lugar (geo:) aparece no mapa do próprio Erevos; um evento de agenda oferece **Adicionar aos lembretes**, como um arquivo de agenda. As conversas ocultas também têm esta página.
7. **Meu link**, abaixo das três, é o código QR e o link de contato deste celular. Deixe o outro celular ler o código
   com a câmera, e depois abrir o link no {=Erevos}. A tela **Adicionar um contato** mostra o que ele contém: toque em
   **Adicionar à conversa** só se você mesmo o leu. **Adicionar e vincular a um dos meus contatos** também adiciona a
   pessoa, vinculada ao contato que você escolher, cujo nome a conversa recebe. O código é curto, então qualquer
   câmera o lê. Quem o lê responde com o próprio link de contato, e depois este celular escreve para a pessoa
   primeiro. O código é novo cada vez que a página abre, e vale uma vez: quem o ler primeiro vira contato na hora;
   quem o ler depois, ou pegar o link que você compartilha, escreve primeiro um pedido de mensagem. **Código QR
   grande, sem internet** mostra o código inteiro no lugar, que funciona por perto sem internet, e **Código QR
   pequeno** volta atrás. **Compartilhar**, embaixo, envia um link curto que qualquer app deixa tocar; no Android ele
   abre o {=Erevos}, que pergunta antes de aceitá-lo. Para adicionar alguém com o código QR de contato dela, seu celular
   precisa antes de um servidor. Este código QR só funciona se os dois celulares tiverem um servidor, como diz a página:
   senão, use **Está do meu lado**, ou um convite de **Está longe**. **Ler o da outra pessoa** e **De uma foto do código QR da
   outra pessoa**, embaixo, leem daqui o código do outro celular. O mesmo vale por toque: enquanto o código pequeno de
   contato aparece e o NFC está ligado no Android, o outro celular o pega se você encostar a parte de trás dele na do
   seu. Só funciona com o Erevos em primeiro plano, não em segundo plano, e nunca com o código QR grande. No Android, enquanto um código QR do Erevos aparece para ser lido, aqui ou em qualquer outro lugar do Erevos, a tela fica acesa e com o brilho máximo, por até 3 minutos, para que a outra câmera o leia na hora; quando o código fecha, a tela volta a ficar como o celular a ajusta.

**Encostar os celulares**, no Android ou no Sailfish OS com NFC, vem primeiro em **Adicionar um contato** quando este celular consegue. Toque nele nos dois celulares e encoste um nas costas do outro, desbloqueados, por 2-3 segundos: num toque cada um dá ao outro seu link de contato, e cada um adiciona o outro já **Verificado**, como com as imagens de **Está do meu lado**. Só responde um celular com essa página aberta, só enquanto o Erevos está na frente com a tela desbloqueada, e no máximo por 10 minutos. Com o NFC desligado, **Ligar o NFC** abre as configurações do celular. Dois celulares com Sailfish OS precisam ambos do Sailfish OS 5. **Ou escaneie um código QR**, embaixo, é para um iPhone, um computador, ou quando o NFC não pega. Depois dos 10 minutos, **Encostar de novo** começa outra vez. Um toque só prova que um celular estava a poucos centímetros do seu, então encoste só no celular que você vê na mão da pessoa. Os detalhes da conversa dizem então **Verificado ao encostar** em **Número de segurança**. Separados cedo demais, o celular que pegou o do outro mas não deu o seu avisa: encoste-os de novo.

Qualquer que seja a forma escolhida, ela termina em **Vocês estão conectados**: a imagem da pessoa, **O nome dele nas
suas conversas**, que o celular dela pode ter dito e que você pode mudar, e **Escrever uma mensagem** ou **Adicionar
outra pessoa**. A nova conversa aparece na tela inicial com o nome **contato** e os primeiros caracteres da chave da
pessoa, até ter um nome: **Renomear** nos detalhes dela dá um. Logo depois de adicioná-la aqui, **Vincular a um dos
meus contatos**, abaixo do aviso de que ela foi adicionada, permite escolher um dos seus contatos (**Agora não** deixa
como está): a conversa recebe o nome desse contato, se não tiver um próprio, e o cartão do contato mostra a conversa.
As conversas ocultas só oferecem os próprios contatos, nunca os do celular. Basta que um celular adicione o outro:
adicionar um link começa uma conversa criptografada e diz ao outro celular como responder, então ele lista a conversa
na próxima vez que olhar a sua fila, o que faz a cada poucos segundos.

**O que o servidor vê de uma conversa:** todos os seus contatos escrevem na sua única fila. Depois que cada celular recebeu
uma mensagem do outro, toda mensagem entre eles é selada mais uma vez para o celular a que se destina, com uma chave que
esse celular deu dentro da conversa, então para o servidor cada uma é um punhado de bytes aleatórios de um entre poucos
tamanhos, e ele não consegue saber por elas a que conversa pertencem. A primeira mensagem de uma conversa, e as enviadas
antes de a resposta chegar, ainda o mostram. O servidor ainda vê que endereço coloca cada mensagem, e quando. E cada uma
diz ao servidor, num byte que ele lê, o que carrega: uma mensagem que alguém lê, uma comunicação entre celulares (que uma
mensagem chegou ou foi lida, digitando, estar online, reações, chaves novas), ou uma chamada que toca. Então o servidor vê
quais são mensagens, e quando uma chamada começa, estejam as notificações ativadas ou não: é assim que o aviso de um
app web fechado consegue contá-las, e o aviso das conversas ocultas fechadas.

### Formas de entrar no servidor

Um servidor que pede um token deixa um celular entrar de quatro formas. Cada forma termina com um token próprio do celular
ali, então quem cuida do servidor pode tirar qualquer celular sozinho.

- **Um lugar aberto:** um servidor que os dá, como o do LPHL, dá por conta própria um lugar a um celular que não tem um
  ali, sem convite e sem conta. No primeiro início, quando os passos terminam, o Erevos pega um no servidor
  do LPHL e cria ali a sua fila (veja [Primeiros passos](#start)); **Usar o servidor do LPHL**, na tela inicial de um
  espaço sem servidor e sem conversas, também pega um. O celular faz o próprio token e dá ao servidor só o SHA-256 dele.
  Um lugar assim é para as suas próprias conversas: ele não pode convidar nem emprestar lugares. A cada dia pode criar
  20 filas, passar 300 MB de arquivos pelo servidor, cada um de no máximo 100 MB, pegar 30 vezes o que uma chamada pelo servidor precisa e enviar 5000
  mensagens para outros servidores: ao chegar a um desses limites, o Erevos avisa, e tudo continua no dia seguinte. Ao
  mesmo tempo pode ter 8 MB de mensagens esperando e 20 guardadas para mais tarde, e todos os lugares abertos juntos
  ocupam no máximo a metade do que o servidor guarda de cada coisa, e de arquivos, para nunca o encherem para todos. O
  servidor do LPHL dá 3000 no máximo, 300 por dia e 5 por dia para um mesmo endereço de internet (um IPv6 conta com toda
  a sua rede, pelos seus primeiros 48 bits), e tira aquele cujo celular não se conecta há 100 dias, ou há 30 se nunca
  mais se conectou depois do dia em que foi criado; outro servidor dá 1000, 100 e 3, e tira um depois de 60 dias, ou de
  7, a menos que quem cuida dele tenha escolhido outra coisa. Se ele tirar o
  seu, o Erevos o pede de novo sozinho, com o mesmo token, na próxima vez que chegar ao servidor: sua fila, seus links e
  seus contatos ficam como estavam, porque o servidor guarda as filas por meses. Ele conta os endereços só durante o dia,
  na memória, e nunca os anota. Quando não dá nenhum, a tela inicial diz o porquê, acima das duas formas de adicionar
  alguém ou acima das conversas, com **Tentar de novo** e **Outro servidor**, e o Erevos tenta de novo toda vez que
  abre.
- **Um convite:** um código QR ou link de um celular que já está no servidor (veja Convidar alguém novo abaixo). Nada para
  digitar, e vocês viram contatos na hora.
- **Uma conta:** **Entrar com LPHL**, quando o servidor oferece (veja Entrar no servidor abaixo). Qualquer conta LPHL pode,
  em até 10 celulares.
- **O token do servidor:** o token único para todos, de quem cuida do servidor, digitado em **Token**. O Erevos o troca na
  hora, sozinho, por um token próprio do celular, com o nome que você usa para si nos convites (\`phone\` quando você
  não deu nome), avisa, e a partir daí só usa esse. Assim este celular também pode convidar. Precisa de um servidor que
  aceite convites, de depois do Erevos 3.1.0; com um mais antigo, ou um que não aceita convites, o celular fica com o
  token do servidor e não pode convidar.
- **Os limites:** um celular pode ter 5 convites aguardando ao mesmo tempo e fazer 10 por dia (o dia em UTC); cada um
  é para um celular e dura 7 dias. O servidor deixa entrar 100 celulares por convite no total, contando também os convites
  ainda aguardando, a menos que o operador dele tenha escolhido outra coisa. Os celulares que entraram com uma conta ou
  com o token do servidor não contam nesses 100: o servidor dá um token próprio a 50 celulares por dia que vieram com o token
  dele, e uma conta tem 10 celulares. O servidor atende 512 conexões ao mesmo tempo, sejam de quem forem, a menos que o
  operador dele tenha escolhido outra coisa.
- **Tirar um celular:** quem cuida do servidor apaga a linha dele no arquivo de tokens do servidor: ele não pode mais usar o
  servidor, enquanto os celulares que ele convidou ficam com o deles. Se ele já teve o token do servidor, também trocam esse
  token, para que ele não possa voltar com ele. Os celulares com token próprio seguem como estão: só um celular com o
  token antigo ainda digitado (não aberto desde então, ou com um {=Erevos} mais antigo) precisa do novo.
- **As conversas ocultas** mantêm o token do servidor digitado para elas: trocá-lo no mesmo momento que o do espaço
  mostraria ao servidor que elas são deste celular. Quando o token do servidor mudar, digite o novo no **Para usuários
  avançados** delas.

**Por quê:** o servidor dá a cada conexão uma thread própria, então só atende um certo número ao mesmo tempo; e só
acrescenta um certo número de linhas por dia para celulares que vieram com o token único dele, para que um token que foi
parar onde não devia não possa encher o arquivo de tokens. Os lugares abertos são contados do mesmo jeito, para que
ninguém possa pegar todos, e um que não dá acesso a ninguém não pode trazer outros.

### Convidar alguém novo

Um código QR ou link traz alguém novo: o celular da pessoa entra no {=Erevos} no seu servidor, com acesso próprio, sem digitar
nada, e vocês viram contatos um do outro na hora, sem pedido de mensagem.

- **Para convidar:** na tela inicial, toque em **Adicionar um contato** embaixo e depois
  em **Está longe**. O convite é criado na hora e aparece dentro de uma mensagem pronta para enviar: toque em **Enviar
  convite** e escolha o app, ou toque em **O código QR do convite** e deixe a pessoa escaneá-lo com a câmera do celular
  dela. **Para quem é?**, abaixo, abre dois campos, o nome dela nas suas conversas e **Seu nome, para essa pessoa**:
  preencha-os, ou deixe os dois vazios. Aberto de novo enquanto ninguém o pegou e ainda falta pelo menos um dia,
  mostra o mesmo convite, então não gasta nenhum dos 5 em espera nem dos 10 por dia; **Convidar outra pessoa** cria um
  novo, e **Pegar este convite de volta** fecha o link dele enquanto nenhum celular o pegou. Ele vale para uma pessoa,
  por 7 dias, ou menos se o convite do servidor acabar antes. Quem o pega primeiro fica com ele, então dê só a essa
  pessoa. As primeiras mensagens entre vocês abrem com chaves feitas só para esse convite, que o Erevos apaga 3 meses depois que ele acaba: depois disso, nem quem pegar mais tarde um dos celulares consegue abri-las. Para alguém que está perto de você, **Está do meu lado** também mostra um convite assim como código QR. Num
  celular Android com o NFC ligado você também pode entregá-lo por toque: encoste a parte de trás do celular da pessoa
  na parte de trás do seu enquanto o código aparece, e o celular dela abre o link sozinho, no {=Erevos} se estiver
  instalado, ou então na página web do {=Erevos}, que oferece o {=Erevos}. Se o NFC estiver desligado, a página diz para
  ligá-lo nas configurações do Android.
- **Para entrar:** toque no link que a pessoa enviou, ou leia o convite com a câmera e abra o link no Erevos: ele abre
  **Um convite para o {=Erevos}**, e você toca em **Aceitar e começar a conversa** só se ele veio dessa pessoa. Dentro do Erevos, **Tenho o
  código dele** em **Adicionar um contato** também aceita um convite: toque em **Ler o código QR da outra pessoa** e tire uma
  foto do convite na tela dela, ou em **De uma foto do código QR da outra pessoa**, ou cole o link no campo dali e
  toque em **Adicionar**. O Erevos obtém acesso próprio ao servidor dela e uma fila ali, adiciona a pessoa e diz
  **Boas-vindas ao Erevos**. A primeira mensagem dele avisa o celular da pessoa, que adiciona este como contato na
  hora, com o nome que ela digitou.
- **As outras formas de entrar:** em **Adicionar um contato**, **Para usuários avançados** abre as demais, para quem as
  procura: **Entrar com LPHL** faz o login deste celular no servidor do LPHL com uma conta LPHL, no navegador (veja
  Entrar no servidor abaixo), e depois você adiciona os seus contatos pelos convites ou links deles; **Começar sem servidor**, como em Sem nenhum servidor, em Pelo Nostr; e as configurações do servidor, como de 1 a 3 acima. Um convite é a
  forma mais simples de entrar, e no servidor um celular convidado tem só um nome de letras e números ao acaso.
- **Um servidor seu:** na mesma tela, em **Onde suas mensagens esperam**, **Tenho um servidor meu** recebe o endereço de um servidor que é seu, ou da sua família, do seu grupo ou do seu trabalho, e o código que você recebeu para ele (o token do servidor; deixe vazio se o servidor não tiver). **Conectar** testa na hora, e nada é guardado se o servidor não responder. Enquanto este celular ainda não tem servidor, **Não tenho convite** em **Adicionar um contato** também abre esta tela.
- **Outro servidor:** embaixo de **Entrar com LPHL**, **Minha conta está em outro servidor…** recebe o endereço de outro servidor, como
  quem cuida dele te passou, por exemplo relay.example.org: o cartão então faz o login lá, com o nome das contas que
  esse servidor aceita, ou diz que não oferece login, e aí quem cuida dele pode te dar um convite. **Voltar para** traz de
  volta o do LPHL.
- **O que o seu servidor precisa permitir:** o acesso próprio é um convite para o seu servidor (veja Convites para o servidor
  abaixo), então só vem de um celular com token próprio num servidor que aceita convites. Ele conta entre os seus
  convites, com um nome de letras e números ao acaso, e continua mesmo quando o seu termina. Um celular com o token
  único do servidor para todos troca-o primeiro por um próprio (veja Formas de entrar no servidor acima); onde o servidor não
  faz isso, ele não cria convite: entre no servidor primeiro (abaixo do **Token**, em **Para usuários avançados**), ou
  aceite um convite para ele. Quando o seu servidor não aceita convites, o convite ainda torna vocês contatos, e o
  celular da pessoa usa o seu servidor só como o seu link de contato permite, como em Sem servidor próprio abaixo. Um
  convite assim só abre num celular que já tem o {=Erevos}.
- **Um celular que já tem servidor** mantém o próprio: o convite só adiciona vocês, e vocês viram contatos na hora do
  mesmo jeito.
- **O que fica guardado:** o seu celular guarda o segredo de cada convite e o nome para a pessoa, selados no espaço,
  até ele ser usado ou terminarem os 7 dias dele, 20 no máximo ao mesmo tempo. Nada disso fica no servidor além do convite
  para o servidor.
- [~] **Por SMS, para alguém que ainda não tem {=Erevos}:** no Android, o cartão de um contato que não está no Erevos tem
  **Convidar por SMS**. Ele escreve um SMS para o primeiro número da pessoa com um link curto, no app de SMS (o do
  próprio Erevos quando ele é o app de SMS do celular), para você enviar ou não. A página do link no servidor web do
  LPHL oferece o {=Erevos} à pessoa (o app Android, ou o app web num iPhone) e depois abre o convite nele; no app web num
  iPhone, ela cola o link em **Tenho um convite**. Ela toca em **Aceitar e começar a conversa**: o celular dela entra no seu servidor como acima
  e responde ao seu por ele, o que a adiciona, vinculada a esse número e com o nome do cartão. A primeira mensagem dele,
  que vai sozinha, torna você contato dela, com o nome que você usou para si no seu último convite. O convite vem
  depois do **#** no link, que não é enviado a nenhum servidor web, mas a operadora vê o SMS, como todo SMS: por isso é
  para uma pessoa, por dois dias, e quando os dois dias acabam sem nenhum celular tê-lo usado, o seu celular revoga o
  convite dele para o servidor. Precisa de um servidor que deixe o seu celular convidar, como acima.
- [~] **Falar no {=Erevos}, a partir de um número ou contato:** no Android, o menu de um número no **Telefone** (no teclado, em
  **Recentes**, **Favoritos** e no **Correio de voz**), uma conversa de SMS mantida pressionada na lista ou o **⋮** dela, e o
  cartão de um contato têm **Falar no {=Erevos}**. Se um dos seus contatos do {=Erevos} tem o número, a conversa dele se
  abre; se vários o têm, pergunta quem. Senão, oferece **Convidar por SMS**, como acima, ou **Escolher nas minhas conversas
  no {=Erevos}** se ele já está lá, e então o número passa a ser dele. Só o seu celular procura o número, nos seus contatos
  e conversas: nenhum servidor é consultado. Nunca procura nas conversas ocultas. Um convite escrito para o mesmo número há menos de um dia e ainda não usado é dado de novo.

### Sem servidor próprio

Um celular sem servidor conversa pela internet do mesmo jeito: ao adicionar o link de um contato cujo servidor empresta
lugares, ele pega um lugar ali, sem token.

- **Como:** adicione o link da pessoa como no passo 6, sem nada em **Servidor**. O Erevos diz que agora você tem um lugar
  no servidor dela, emprestado pelo link dela, e a partir daí o usa como seu: o seu próprio link o nomeia, então outras
  pessoas também chegam até você ali.
- **Quem empresta:** o seu link leva um bilhete para um lugar no seu servidor só quando você ativa **Compartilhar um
  lugar no meu servidor com este link**, em **Meu link** na tela **Adicionar um contato**, e só para o link mostrado naquele
  momento: na próxima vez que ela abrir, estará desativado de novo. O servidor precisa de uma chave para o envio em dois
  saltos, e só empresta depois que quem cuida dele ativa o empréstimo; essa pessoa também pode revogar os lugares de
  um bilhete. Um bilhete dura 30 dias e dá até quatro lugares. Qualquer pessoa que vê um link com bilhete pode pegar
  um lugar com ele, então dê esse link só a quem você quer.
- **O que um lugar emprestado não faz:** as mensagens para contatos em outros servidores vão direto ao servidor deles, que
  então vê o endereço do seu celular. Ele não guarda nada para depois (uma mensagem enviada mais tarde espera no
  celular), não dá servidor de chamadas (as chamadas vão direto entre os celulares), e cria no máximo mais 4 filas e envia
  no máximo 50 MB de arquivos por dia. O seu link não empresta nada adiante.
- **O seu próprio servidor, em vez disso:** digite o endereço dele em **Servidor**: o lugar emprestado é liberado, e os
  contatos ficam sabendo do novo pela sua próxima mensagem.
- **Um link sem bilhete** (de um servidor ou Erevos mais antigo): um servidor que não pede token é usado como está; senão
  vocês só se alcançam por perto, até você ter um servidor.

**Por quê:** um link com bilhete é uma chave do seu servidor para quem o vê, então o seu link só leva um quando você
escolhe, para o link mostrado naquele momento, e o servidor só empresta depois que quem cuida dele permite. Os arquivos de
um lugar emprestado ficam limitados a umas poucas fotos e mensagens de voz por dia, para que ele nunca ocupe todo o
armazenamento do servidor.

### Convites para o servidor

Um celular com token próprio num servidor que aceita convites pode deixar mais um celular usar esse servidor, com um token
próprio desse celular, para que nenhum token seja digitado ou repassado.

- **Para convidar:** em **Para usuários avançados** na tela **Adicionar um contato**, abaixo do **Token**, toque em
  **Convidar para o servidor**, digite para quem é e toque em **Criar o convite**. Abre-se um código QR: deixe o celular
  da pessoa lê-lo com a câmera e abrir o link no Erevos, ou toque em **Compartilhar o convite** e envie para ela. Vale
  para um celular por 7 dias, e quem o pegar primeiro fica com ele, então mostre só para ela.
- **Para aceitar um:** o link abre **Convite para um servidor**, com o endereço do servidor: toque em **Usar este servidor** só
  se ele veio de alguém que você conhece. No Erevos, **Tenho o código dele** em **Adicionar um contato** também aceita um
  convite: com **Ler o código QR da outra pessoa**, **De uma foto do código QR da outra pessoa**, ou o link dele
  colado no campo dali. O Erevos cria um token para este celular, guarda-o com o endereço do servidor só neste espaço e
  cria a sua fila ali. Se o celular usa outro servidor, ele pergunta antes, e os contatos ficam sabendo da sua nova fila
  pela sua próxima mensagem. O Erevos aceita um convite para um servidor wss://, ou para um ws:// só numa rede doméstica
  (como \`ws://192.168.1.10:7879\`). As conversas ocultas não aceitam convites.
- **Seus convites:** listados abaixo do botão, aguardando ou em uso. **Revogar** revoga um que ainda está aguardando, ou
  corta na hora o celular que o pegou, só ele: os celulares que ele convidou por sua vez ficam com o deles. O que o seu
  celular enviou sozinho a um contato sem servidor (veja [Sem nenhum servidor](#nostr-only)) também é um deles: depois que o
  celular dele entrar com esse convite, a conversa com esse contato avisa, só no seu celular, com **Revogar** abaixo
  dessa linha enquanto ele estiver lá.
- **O deles fica:** um celular que você convidou fica com a linha dele no servidor mesmo quando a sua cai, porque o celular
  que convidou você a revogou, a conta com que você entrou não pode mais usar o servidor, ou o operador dele a tirou, e o
  mesmo vale para os celulares que ele convidou. Só os seus convites ainda aguardando não deixam mais ninguém entrar.
- **O que o servidor guarda:** para aquele celular um nome de letras e números ao acaso, que não diz nada de quem ele é (o
  nome que você digitou fica no seu celular; um {=Erevos} anterior ao 6.0.0 dava esse nome ao servidor, em letras latinas),
  que você o convidou, e uma impressão digital do token dele, não o token. Quem cuida do servidor vê isso, e pode tirar
  qualquer celular dele. Um celular pode ter 5 convites aguardando ao mesmo tempo, e fazer 10 por dia, e o servidor só
  deixa entrar um certo número de celulares por convite (100, a menos que o operador dele tenha escolhido outra coisa).
- **Quem pode convidar:** um celular com token próprio, num servidor cujo operador ativou os convites (veja
  [Rodar o seu próprio servidor](#own-relay)). Um celular com o token único do servidor para todos troca-o primeiro por um
  próprio (veja Formas de entrar no servidor acima). Com um lugar emprestado não há **Convidar para o servidor**.

**Por quê:** o servidor guarda só uma impressão digital de cada token, nunca o token, então o arquivo dele não diz a
ninguém como se conectar. E um convite nomeia um servidor wss://, ou um ws:// em casa, então ele nunca pode mandar os
pedidos do seu celular pela internet às claras.

### Entrar no servidor

Um servidor pode deixar os celulares entrarem com uma conta em que o operador dele confia, como a do LPHL, em troca de um
token próprio, sem nada para digitar no Erevos.

- **Para entrar:** digite o endereço do servidor em **Servidor**. Quando o servidor oferece, **Entrar com LPHL** aparece abaixo
  do **Token**. Toque nele: o navegador abre a página de login, onde você digita o seu nome e a sua senha, que o
  Erevos nunca vê. A página do servidor mostra então seis dígitos. No Android, toque ali em **Abrir o {=Erevos}** e o Erevos
  conclui o login sozinho; caso contrário, digite-os como descrito a seguir. De volta ao Erevos, que leva você direto
  para **Código da página**, digite-os ali e toque em **Concluir o login**: o celular guarda o token dele com o
  endereço do servidor só neste espaço, e cria a sua fila ali. Digite o código só no Erevos do seu próprio celular e não
  o dê a ninguém, mesmo que peçam: quem o digitar usa o servidor como você. Depois de 5 códigos errados o login acaba:
  entre de novo. O Erevos só abre uma página de login no próprio endereço do servidor, por https.
- **Entrar de novo** no mesmo celular substitui a linha dele no servidor, quando o token dele é o que ele recebeu desse
  servidor. Cada celular recebe uma linha própria, 10 no máximo para uma conta.
- **O que o servidor e o LPHL veem:** o servidor dá à linha do celular o nome do seu usuário (\`lphl:nekten\`), e a cada hora
  pergunta ao LPHL se a conta ainda pode usá-lo: assim que a conta é fechada ou desativada, ou o LPHL não pode ser
  consultado por 3 dias, a linha cai, e o celular não pode mais usar o servidor; os celulares que ele convidou ficam com o
  deles. O LPHL vê cada login e essas verificações, mas nada dos seus espaços, conversas ou contatos. Entrar a partir de
  outro espaço com a mesma conta mostra ao servidor que os dois são seus.
- **As conversas ocultas** não fazem login.

**Por quê:** a página mostra o código e você o digita no Erevos, não o contrário, então um link de login que outra
pessoa envie a você não rende nada a ela: só quem entrou vê o código, e cinco errados acabam com o login. O Erevos só
abre uma página de login no próprio endereço do servidor, por https, então nada que responda no lugar do servidor pode
mandar você para uma página em outro lugar. E um provedor que não pode ser consultado por um tempo não corta nenhum
celular na hora: só 3 dias sem uma resposta válida cortam. E o botão **Abrir o Erevos** é igualmente seguro: o link
contém só os seis dígitos, que não reivindicam nada sem o segredo que só o celular que iniciou o login tem, então um
app que pegasse o link não obtém nada.

### A própria chave do servidor

Assim que o Erevos conhece a chave do seu servidor (ele pergunta ao servidor na primeira vez, ou um link de contato a
informa), toda conexão com esse servidor começa com uma verificação: o servidor tem de provar que tem essa chave, e o token e
tudo o que vem depois vão criptografados para essa chave, dentro da própria criptografia da conexão (TLS). Em **Como
você se conecta agora**, o Erevos diz então que o seu servidor provou a própria chave. A partir daí, este espaço nunca mais
acessa esse servidor sem a verificação.

- Um servidor mais antigo que este app não prova nada: funciona como antes, e **Como você se conecta agora** diz que ele é
  mais antigo. O Erevos tenta de novo a cada hora.
- Um servidor que não consegue provar a chave que o Erevos guarda para ele não recebe nada, e as suas mensagens esperam;
  **Como você se conecta agora** diz isso em vermelho. Só se o operador dele lhe disse que ele tem uma chave nova,
  toque em **Ele tem uma chave nova**: o Erevos então aceita a chave que o servidor der em seguida.

**Por quê:** o certificado da conexão diz só que quem responde tem um certificado para o nome do servidor, que uma empresa
que emite certificados também pode dar a outra pessoa, por engano ou quando obrigada. A própria chave do servidor só está
no próprio servidor, então ninguém no meio pode se passar por ele, e um certificado renovado não muda nada.

**Pós-quântico:** com um servidor tão novo quanto este app, essa verificação também usa uma nova chave pós-quântica
(ML-KEM) a cada conexão, então nem um computador quântico construído mais tarde consegue abrir o que passou entre você
e o seu servidor, mesmo que alguém tenha guardado tudo. **Como você se conecta agora** diz então **Pós-quântico**. Uma
mensagem a um contato em outro servidor, pelo seu, é selada para aquele servidor do mesmo jeito assim que ele dá a sua
chave pós-quântica, que prova com a própria chave. Com um servidor mais antigo tudo funciona como antes, e ainda não é
pós-quântico. Não auditado.

### O número de segurança {#safety}

Abra a conversa, toque no nome dela e depois em **Número de segurança**. Os dois celulares mostram os mesmos 60 dígitos
para vocês dois. Comparem pessoalmente ou numa chamada: se forem iguais, não há ninguém no meio. Se forem diferentes,
não confie nessa conversa, e adicione o link de novo, lido do próprio celular da pessoa. Depois que ela tiver conectado
um dispositivo, ele também diz quando a lista de dispositivos dela mudou pela última vez: as suas mensagens também vão
para cada lugar dessa lista, então se ela não conectou nem desconectou um nessa época, pergunte a ela.

Se vocês estão longe, ligue para o contato pela conversa e toque em **Verificar** na chamada. Seis imagens aparecem sozinhas nos dois celulares:
leiam em voz alta um para o outro, na ordem. Se forem as mesmas, toquem em **São as mesmas** nos dois celulares; cada um marca
o outro por conta própria e diz que foi conferido **em uma chamada**. Se não forem, pode haver alguém no meio: não diga nada particular e tentem mais uma vez.
As imagens são novas a cada vez, e ninguém pode escolhê-las. Diga sim só se você conhece a voz, porque uma voz pode ser
falsificada. Pessoalmente é mais seguro, por isso só um contato conferido pessoalmente pode ajudar você com o Erevos Help. Os dois lados precisam de um {=Erevos} tão novo quanto este;
não em um dispositivo conectado, nem em chamadas de grupo.

Lado a lado, vocês podem conferir com códigos em vez de ler os dígitos: abaixo do número, cada celular mostra um
código QR. Toque em **Tirar foto do código dela** e fotografe o código no celular da pessoa; depois deixe que ela faça
o mesmo com o seu. Quando bate, a linha diz **Conferido pessoalmente**. Cada celular marca o outro só pelo que ele
mesmo viu, e nada é enviado. Se disser que não bate, pode haver alguém no meio: não confie nessa conversa. **Escolher
uma foto do código dela** confere, em vez disso, uma foto do código que você já tem. A marca **Conferido
pessoalmente**, com o dia, fica até você tocar em **Tirar a marca**. Ela fica neste celular, vai com a conversa quando
ela entra nas conversas ocultas ou sai delas, e não é passada para os seus dispositivos conectados. Um código de um
{=Erevos} mais novo avisa: atualize o Erevos e tire a foto de novo. O código também confere as chaves de assinatura
pós-quânticas (ML-DSA) das duas contas, cada uma onde os dois celulares a têm, então também ali não bate uma chave que
alguém tenha colocado no meio; o número de 60 dígitos continua o mesmo. Um {=Erevos} de antes desta conferência lê o
código novo como de um {=Erevos} mais novo: atualize-o lá. Se as duas chaves foram comparadas, a nota sob a
conversa termina com «também com as chaves pós-quânticas».

No Android ou no Sailfish OS com NFC você pode encostar em vez de fotografar: abaixo do número, toque em **Encostar os celulares** nos dois celulares e encoste um nas costas do outro. Cada celular confere o código do outro com as chaves que tem, como com uma foto, e diz **Conferido pessoalmente** quando bate; se não bater, diz isso, e pode haver alguém no meio. **Ou escaneie um código QR** volta aos códigos.

**Por quê:** o código tem só um hash das duas chaves, numa ordem que distingue os dois celulares, então uma foto da
sua própria tela não confere nada, e uma foto do código não diz quem vocês são a quem não tem as duas chaves.

**A etiqueta embaixo do nome:** no topo de cada conversa uma etiqueta diz, em palavras e cor, como ela é protegida.
**Criptografada · Verificada** (verde): criptografado de ponta a ponta, e você verificou pessoalmente que é a pessoa.
**Criptografada · Não verificada** (âmbar): criptografado de ponta a ponta, mas o nome sozinho não prova nada até você
verificar. **Criptografada de ponta a ponta** (verde): uma conversa num dispositivo vinculado, sem
verificação para mostrar; um grupo diz isso embaixo do nome. **PQ** ao lado da etiqueta quer dizer que as mensagens da conversa já são também
pós-quânticas, e um grupo diz **· PQ** embaixo do nome; tocada, a etiqueta diz sim ou não, e por que ainda não. {+**Criptografada · Chaves não comparadas** (âmbar):
uma conversa XMPP ou Matrix cujas chaves de dispositivos vieram como o servidor as deu. **Só até o servidor** (cinza): uma conversa Matrix ou XMPP sem criptografia de ponta a
ponta, que o servidor pode ler. }{~**Sem criptografia** (vermelho): SMS, que a operadora pode ler. }Toque na etiqueta
para ver o que fica escondido de quem; quando diz Não verificada, **Verificar contato** abre o número de segurança.
Segure uma mensagem para ver onde ela está: **Esperando neste celular**, **No servidor, criptografado**, **Chegou ao
celular da pessoa** ou **Lida**. Uma mensagem por rádio diz também se o rádio a enviou e se ela foi ouvida.
Com **Onde está a mensagem, ao vivo** ligado (**Aparência** → **Movimento**), a linha sob cada mensagem sua diz isso em
palavras conforme avança: **espera aqui**, **chegou ao servidor**, **chegou ao aparelho**, **lida**; num grupo,
**chegou a todos os aparelhos** e **lida por todos**{~; um SMS, **enviada**}.

**Grupos pós-quânticos:** um grupo de até 30 membros é pós-quântico: nem um computador quântico futuro abrirá o que foi escrito nele. Um grupo público criado agora também é; um grupo público mais antigo continua clássico, tal como um criado com mais membros, e o Erevos diz isso antes de criá-lo. Um grupo mais antigo passa a pós-quântico assim que o app de cada membro puder, e diz isso na conversa; até lá, e enquanto tiver mais de 30 membros, fica como estava. Quem tem um app mais antigo não entra num grupo pós-quântico até atualizá-lo. Um grupo pós-quântico, criado assim ou convertido, tem no máximo 30 membros. Quando mais pessoas vão entrar, o Erevos pergunta a quem o administra: continua pós-quântico, ou cresce até 100 membros e deixa de ser, assim que o telefone de cada membro responder. O que foi escrito antes continua protegido. Um grupo que continua clássico diz isso uma vez na conversa; toque no nome dele para ver porquê.

**Assinaturas pós-quânticas:** assim que a app de um contacto dá à sua a chave pós-quântica dela, na vossa conversa, a sua guarda-a para sempre e só aceita uma conversa nova desse contacto, ou de um dos seus dispositivos ligados, assinada com ela. Assim nem um computador quântico construído mais tarde pode começar uma conversa em nome dele. O número de segurança não muda. Quem conhecer só depois de existir um computador assim não fica coberto.

**Um novo dispositivo:** quando um contato vincula um dispositivo à conta dele, ou desvincula um, a conversa diz: a etiqueta fica âmbar, **Criptografada · Novo dispositivo**, e uma linha acima das mensagens diz quando, com **Verificar de novo** e **Foi a própria pessoa**. Antes da próxima mensagem, foto, mensagem de voz ou chamada, você é perguntado uma vez **Tem certeza?**: **Verificar primeiro** abre o número de segurança, **Enviar mesmo assim** envia e não pergunta mais até os dispositivos dele mudarem de novo. A lista de dispositivos de cada conta é preenchida para não dizer quantos há, mas mostra que um mudou, vinculado ou desvinculado; seus contatos veem o mesmo dos seus. Só a própria conta pode vincular um dispositivo, nunca o servidor, então importa se outra pessoa esteve com o telefone dele.

### Apresentar dois contatos

Nos detalhes da conversa de um contato, **Apresentar a um contato** deixa você escolher outro dos seus contatos e
**Perguntar aos dois**. Cada um é perguntado na sua conversa com ele, por uma mensagem que cita o outro com o nome que
você deu; os dois precisam de um nome. Cada um responde **Dizer sim** ou **Dizer não** nessa conversa. Só se os dois
disserem sim eles viram contatos: aquele de cuja conversa você fez a apresentação escreve primeiro, e o celular do
outro o aceita na hora, com o nome que você deu. Se um disser não, nada acontece, e o outro não fica sabendo. Uma
apresentação espera uma semana.

**Por quê:** tudo vai dentro da criptografia das suas conversas com cada um, então nenhum servidor vê quem é apresentado
a quem. Você só repassa o link de contato que o segundo escolheu dar, depois de dizer sim. Como quem apresenta poderia
fazer passar outra pessoa, compare o número de segurança com o novo contato como com qualquer outro.

### Enviada, chegou e lida

Acima da primeira mensagem de cada dia, em todas as conversas, também nos grupos e na Conversa comigo, o dia aparece
em destaque: **Hoje**, **Ontem**, o dia da semana na última semana e, antes disso, o dia da semana com a data, como
**Terça-feira, 10 de novembro**.

Abaixo de cada uma das suas mensagens para um contato, **✓** diz que o servidor ou um celular por perto a pegou, **✓✓**
que ela chegou ao celular da pessoa, e **✓✓✓** que a pessoa a leu. O celular dela avisa o seu, dentro da criptografia,
na próxima vez que cada um olhar o servidor, ou na hora quando estão perto. Uma mensagem conta como lida assim que a
conversa dela aparece na tela. **Marcar tudo como lido** no menu ⋮ conta do mesmo jeito: os celulares deles são avisados
na próxima olhada no servidor.

Em um grupo que não é público, as suas mensagens têm as mesmas marcas, para todos os outros membros juntos: **✓**
depois de enviada, **✓✓** quando a mensagem chegou ao celular de cada membro que estava no grupo quando você a enviou,
e **✓✓✓** quando todos a leram. O celular de cada membro avisa o seu, numa mensagem de grupo silenciosa destinada só a você, criptografada de ponta a ponta como o resto do grupo: que a mensagem chegou, alguns segundos depois (junto com
as outras que chegaram nesse meio-tempo, numa só), e que foi lida, assim que o grupo aparece na tela. Segure uma
mensagem sua e escolha **Quem leu** para ver quem a leu e quando, em que celular ela chegou e quando, e quem ainda não
fez nem uma coisa nem outra, em **Ainda não**. Um membro cujo {=Erevos} é mais antigo que estas marcas não avisa nada,
então fica em **Ainda não** e a mensagem fica em **✓**. Os grupos públicos não têm marcas. Um computador conectado a
este celular mostra as mesmas marcas.

- **Enviando…:** no momento em que você toca em Enviar, o celular dá uma vibração curta, o campo se esvazia e a
  mensagem aparece, marcada **Enviando…** até o servidor ou o celular da pessoa pegá-la. Se ela não puder ir nem puder
  esperar, as palavras dela voltam para o campo. Sair da conversa enquanto ela mostra **Enviando…** não a perde: ela
  vai, ou fica marcada **Aguardando**.
- **Aguardando:** uma mensagem que nada pôde pegar, porque o servidor não está acessível e o celular da pessoa não está
  perto, fica na conversa marcada **Aguardando**, e vai sozinha, em ordem, assim que o servidor ou o celular da pessoa por
  perto puder pegá-la, enquanto um espaço estiver aberto; então ela mostra **✓**. Um texto aguarda na hora. Uma
  mensagem de voz, foto ou arquivo pergunta antes: **Deixar aguardando** ou **Apagar**. Uma foto ou arquivo pergunta o mesmo se a conexão cair durante o envio. Uma mensagem aguardando é
  apagada só neste celular. Nas conversas ocultas ela também aguarda, mas vai só pelo servidor delas, nunca para o celular
  por perto nem por LoRa: enquanto elas estão abertas, ou, com **Receber quando fechadas** ativado, enquanto o espaço
  está aberto. Quando a fila do contato no servidor está cheia, um texto, mensagem de voz, foto ou arquivo ainda vai para
  os dispositivos conectados dele, se tiver algum, aparece como enviado, e é tentado de novo para o celular dele
  enquanto as conversas ocultas ficam abertas: se forem fechadas antes de ele ir, o celular da pessoa nunca o recebe.
- **Por que aguarda:** abaixo de uma mensagem marcada **Aguardando**, uma linha diz quando ela foi tentada pela última
  vez e o que a impediu, como **Última tentativa 14:27: o servidor não respondeu a tempo**, e, para uma foto ou
  arquivo em partes, quantas já tinham ido. **Ainda não foi tentado desde que o Erevos abriu** diz que ainda não houve
  como tentar, e **Uma mensagem anterior para essa pessoa vai primeiro**, que ela espera a sua vez. Assim que outra mensagem para essa pessoa sai, o que espera por ela sai logo depois. O motivo fica só
  enquanto o Erevos está rodando, nunca é gravado no celular e não diz o nome de nenhum servidor.
- **Enviar mais tarde:** segure a seta de enviar e escolha **Mais tarde…**, ou toque em **+** e depois em **Enviar mais
  tarde**. Escolha um horário com um toque (**Daqui a 1 hora**, **Hoje à noite 20:00**, **Amanhã 09:00**) ou o dia, a
  hora e os minutos, até um ano à frente, depois **Enviar mais tarde**. A mensagem fica na conversa marcada
  **Agendada** com o horário dela. Ela vai criptografada para o servidor, que a guarda e a envia nesse horário, mesmo que
  este celular esteja desligado ou bloqueado então, e o celular da pessoa a mostra a partir desse horário, não antes.
  Sem nenhum servidor acessível agora, ela espera neste celular e vai para o servidor assim que algum estiver acessível. Sem
  nada digitado, o horário que você escolhe vale para a próxima mensagem, também de texto, e a barra diz isso até ela sair; o mesmo se você tocar no campo enquanto escolhe. Enquanto você
  escolhe, a seta de enviar envia no horário mostrado, nunca na hora. Uma foto ou arquivo
  vai para o seu servidor na hora e fica lá até a pessoa pegá-lo, 14 dias depois do horário no máximo. As conversas
  ocultas também têm isso, do mesmo jeito, pelo servidor delas. Até o horário dela, apague-a para tirá-la do servidor, e ela
  nunca vai. Se a fila do servidor da pessoa mudar antes disso, o Erevos a guarda de novo para a nova na próxima vez que
  acessar o servidor. Com um token próprio deste celular, ela só vai se o celular ainda tiver a sua linha nesse servidor
  então. Uma mensagem sem som continua sem som. Um servidor de antes disso não guarda nada para depois: então a mensagem
  espera neste celular e vai no horário dela enquanto o Erevos roda, também em segundo plano enquanto **Em segundo
  plano** está em **Receber e tocar** (abaixo), ou quando o Erevos abrir de novo.
- **Mensagem de segurança:** digite-a, toque em **+** e depois em **Mensagem de segurança**, e escolha por quanto
  tempo: 6 ou 12 horas, 1, 2 ou 3 dias, ou uma semana. Ela vai para o servidor na hora, como uma enviada para mais tarde, e
  o servidor a envia sozinho nesse horário. Cada vez que você abre o Erevos, depois da senha, ela é adiada de novo por esse
  mesmo tempo, então só sai se você não abrir o Erevos a tempo: se o celular for perdido, levado, quebrar ou ficar sem
  internet, ou se algo acontecer com você. O Erevos rodando em segundo plano não a adia, nem a tela de senha dele, nem
  uma janela deixada aberta que ninguém tocou ou em que ninguém digitou por 10 minutos. Nas conversas ocultas ela é
  adiada enquanto o lugar delas recebe, ou quando você a abre. Na conversa ela aparece marcada como **Mensagem de
  segurança** com o horário em que sairia; apague-a para pará-la. Escreva-a de modo que diga o que é: para o seu contato
  ela chega como uma mensagem comum. Se o servidor não puder ser alcançado quando você abrir o Erevos, ela mantém o
  horário. Ela é criptografada uma só vez e vai de novo para o servidor como está cada vez que é adiada, então não custa
  nada à sua conversa.
  **Por quê:** uma mensagem guardada pelo servidor não precisa de nada deste celular para sair, então quem levar o
  celular não consegue pará-la, a não ser abrindo o Erevos com a senha.
- **Enviar sem som:** segure a seta de enviar e escolha **Sem som**: o celular da pessoa mostra o aviso sem som nem
  vibração. Um Erevos de antes disso não conhece isso e toca como sempre, e o Erevos como app web também, cujo aviso
  vem do navegador. O mesmo vale para o aviso de uma posição de conversas ocultas que está fechada, com **Avisar
  quando chega uma mensagem** ativado, e para o de um espaço fechado com **Também enquanto outro espaço está aberto**:
  eles só perguntam ao servidor quantas chegaram, e o servidor não consegue distinguir uma sem som de outra, pois só a
  mensagem criptografada diz isso.
- **Links:** um endereço web numa mensagem fica sublinhado, também um simples como t.me/name ou example.org/page, como
  o Telegram e o Signal os mostram; um endereço de e-mail ou o nome de um arquivo (photo.jpg) não. Toque nele e o
  Erevos o mostra inteiro, para abrir no navegador só se for para onde você quer ir. Nada é buscado antes disso.
- **Compartilhar de outro app** (Android): no **Compartilhar** de outro app, como o do navegador para uma página,
  escolha **Erevos**. Assim que um espaço estiver aberto, **Enviar para** lista as conversas{~, os grupos e as conversas
  de SMS| e os grupos} que a tela inicial mostrou por último, depois todas as outras conversas e grupos{+, e as conversas das suas
  contas de Matrix, XMPP e Nostr}, com uma busca; nunca as conversas ocultas. Palavras e links abrem no campo de
  mensagem da que você escolher, para ler e enviar ali; uma foto ou um arquivo vai assim que essa conversa ou grupo
  abrir, uma foto na qualidade que você escolheu para as fotos{~, e nunca como SMS}. Um arquivo pode ter no máximo 200 MB{+
  numa conversa do Erevos, 50 MB no Matrix e no XMPP e 20 MB no Nostr}. Ele é criptografado assim que chega, com uma
  chave só na memória do Erevos, e espera assim no celular, também enquanto você digita a senha se o Erevos bloquear
  antes; é removido depois do envio, ou quando você sai de **Enviar para**.
- **A pessoa vê quando você lê:** o seu celular avisa o dela, como o dela avisa o seu, a menos que essa conversa
  apareça offline (abaixo).
- **Quando chegam mensagens:** o Erevos olha o servidor a cada poucos segundos enquanto está aberto e desbloqueado, em
  qualquer tela, e a tela inicial leva a conversa para o topo sozinha. No Android, cada mensagem nova toca, com um
  aviso que diz só quantas chegaram, também enquanto o Erevos está na tela; na conversa ou grupo aberto na tela só toca
  o som, e abrir uma conversa tira da contagem o que chegou ali. Digitar, e que uma mensagem chegou ou foi lida, não
  tocam nada. No Android isso continua também em segundo plano, enquanto **Em segundo plano** está em **Receber e
  tocar** (abaixo): ali ele espera no servidor até algo chegar, um minuto de cada vez, em vez de perguntar a cada poucos
  segundos, e não pergunta mais nada quando nada chegou, para a bateria durar, e um aviso diz só quantas mensagens
  chegaram. Fechado, bloqueado, ou muito tempo em segundo plano de outra forma, não: as mensagens esperam no servidor, até
  14 dias, e chegam quando o Erevos abrir de novo. Uma pergunta ao servidor sem resposta a tempo (uma espera ali, o seu
  minuto e mais meio minuto, qualquer outra coisa 45 segundos, uma parte de um arquivo 2 minutos) conta como falha e é
  feita de novo, para que uma conexão que morreu no caminho, como quando a rede do celular dorme ou muda, não segure
  nada.

### Online, visto por último, e aparecer offline

Enquanto a conversa de um contato está aberta na sua tela, o Erevos pergunta de vez em quando ao celular da pessoa se
ela está aberta lá, e diz que a sua está. Se a dela estiver, a conversa diz **Online** abaixo do nome dela com um ponto
verde, e a tela inicial mostra o ponto na imagem dela. Escrever para alguém também mostra você online para essa pessoa
por dois minutos. Tudo isso vai dentro da criptografia, só entre você e esse contato: o servidor vê uma mensagem de vez em
quando, como em qualquer conversa.

Quando um contato não está online, a conversa dele diz quando ele esteve com o {=Erevos} aberto pela última vez, até o
minuto: **visto por último hoje às 14:32**. O seu celular diz o seu aos seus contatos do mesmo jeito, dentro do que já
vai para eles de qualquer forma (uma mensagem, ou que uma chegou), e uma vez quando um deles abre a sua conversa
enquanto o Erevos está fechado no seu celular, só se ele esteve aberto desde a última vez que foi dito. Fica
desativado em um espaço novo até você ativar, em **Configurações** → **Privacidade e segurança** → **Visto por
último**, ou nos detalhes de qualquer conversa; um espaço criado antes da 7.0.1 o mantém como estava, ativado a não
ser que você tivesse desativado. Vale nos dois sentidos: desativado, ninguém vê o seu, e você também não vê o de
ninguém; quem o via o perde com a sua próxima mensagem. É definido para todo o espaço e seus dispositivos conectados,
cada espaço separadamente. Cada lugar de conversas ocultas tem o seu próprio interruptor, nos detalhes de uma conversa
de lá, e a sua própria hora: enquanto estão abertas, só elas contam como abertas, não o espaço.
Esses horários são exatos: quando você passa do seu espaço para as conversas ocultas dele, ou de um espaço para outro, o que você deixa mostra exatamente o minuto em que o outro abriu, e um contato que você tem nos dois pode saber por isso que os dois são você. Se isso importa para você, desative **Visto por último** em um dos dois.

Com **Avisar quando eu abrir e fechar o Erevos** ligado (em **Visto por último**, ligado a não ser que você desligue), abrir o Erevos
também avisa seus contatos na hora, sem esperar uma mensagem: só aqueles com quem você conversou nos últimos 30 dias e
que também mostram o próprio horário, cada um depois de uma espera aleatória de até um minuto, no máximo a cada 15
minutos, nunca uma conversa que aparece offline nem uma solicitação de mensagem. Quando o Erevos fecha, ou as
conversas ocultas dele, quem foi avisado enquanto estava aberto, e quem ainda esperava o aviso, fica sabendo na hora quando fechou, então o **Visto por
último** dele é esse horário. O servidor então vê algo ir para eles quando você abre e fecha o Erevos, então pode saber
quando você faz isso: desligue, e seu horário vai só com o que já vai para
eles de qualquer forma.

Quando mensagens suas esperam no servidor há dez minutos sem ✓✓, a conversa diz isso acima de onde você escreve: **O celular do contato parece ainda não ter recebido**, com quando ele deu o último sinal; ✕ tira a linha até que uma mensagem sua mais nova espere. Toque na linha para ver o que o seu celular sabe: desde quando o servidor as guarda, quando o celular dele disse pela última vez que uma mensagem chegou ou esteve com o {=Erevos} aberto, e os motivos de sempre: o celular está desligado ou sem internet, o Android parou o {=Erevos} em segundo plano, ou este contato aparece offline, e então o celular dele busca as mensagens sem avisar. Os detalhes da conversa também dizem, em **O celular do contato**: **Recebe em segundo plano** diz **Sim** assim que uma mensagem sua recebe o ✓✓ com o {=Erevos} dele fechado, e **Não · último sinal…** enquanto as suas esperam. Seu celular descobre isso sozinho, pelos ✓✓ que vêm de qualquer forma: nada de novo vai para o contato nem para o servidor. Com **Visto por último** desativado em um de vocês, a linha diz apenas que suas mensagens esperam, sem nenhum horário do celular do contato, e os detalhes dizem que não aparece. Uma conversa que aparece offline não mostra nada disso. Só o celular sabe disso: um dispositivo conectado não mostra nada disso.

Em **O celular do contato** fica também o **Código de verificação de entrega** da conversa, 8 letras e algarismos; toque nele para copiá-lo. Se suas mensagens chegam ao servidor mas demoram a chegar, passe-o para quem administra o servidor: o painel mostra então só o que o servidor sabe agora da fila desta única conversa, quantas mensagens esperam e há quanto tempo, quando o celular do contato perguntou pela última vez e se espera lá agora, e se tem notificações com o app fechado. Nunca mostra o que você escreveu, e não consegue ler nem enviar nada. Mas quem administra o servidor sabe que o código veio de você, e vê quando o celular do contato perguntou pela última vez mesmo que ele esconda quando esteve online: passe-o só quando for preciso. Uma fila nova do contato dá um código novo.

Enquanto você digita para um contato que aparece online, a conversa dele mostra **digitando…** abaixo do seu nome por
alguns segundos, e a sua abaixo do nome dele quando ele digita. Isso é dito no máximo a cada poucos segundos, só
enquanto ele aparece online, nunca para uma solicitação de mensagem. Nos grupos também: o grupo mostra **Anna está
digitando…** abaixo do nome dele, dito aos membros do mesmo jeito, mas não nos grupos públicos nem num com mais de 30 outros.

No **SPEED**, enquanto a conversa de um contato (ou um grupo em que ele está) está aberta e ele aparece online, uma
pequena conexão própria vai direto entre os dois celulares, como numa chamada, e o **digitando…** passa por ela, então o
servidor nunca vê quando você escreve; cada celular vê o endereço de internet do outro, como numa chamada. Até ela abrir,
e no ANONYMOUS e no INVISIBLE, vai como antes criptografado de ponta a ponta pelo servidor. **Avisar quando estou
escrevendo**, em **Visto por último** nos detalhes de uma conversa, tira só a palavra **digitando…**, em todas
as conversas e grupos do espaço. No Android a conexão abre mesmo assim, para [as suas mensagens](#direct), então o celular
do seu contato continua vendo o seu endereço de internet. Nenhuma conexão abre com **Visto por último** desligado, numa
conversa **Pelo Tor** ou com **Aparecer offline**, nem no ANONYMOUS ou no INVISIBLE. As conversas ocultas, e os grupos delas, avisam como estas, direto também no **SPEED**, seja qual for o interruptor.

**Por quê:** estar online só é dito entre você e um contato cuja conversa está aberta, dentro da criptografia, então o
servidor não vê mais do que uma mensagem de vez em quando entre duas pessoas conversando. A hora em que você foi visto
por último viaja dentro dessas mesmas mensagens, criptografada de ponta a ponta: o servidor nunca a conhece. Ela conta
aos seus contatos quando você dorme ou trabalha, e de dois contatos vistos no mesmo minuto dá para supor que conversam
entre si: desative se isso importa para você. Alguém que só tem o seu link, escrevendo como solicitação de mensagem,
não recebe nada de volta até você aceitar: nem que você leu, nem que está online ou digitando, nem quando foi visto
por último. Até você aceitar, só as palavras aparecem: fotos e arquivos esperam sem ser baixados, e os links não
mostram prévia. Se as primeiras mensagens pedem um código, um PIN, uma senha ou dinheiro, prometem dinheiro fácil, ou
o nome parece o de um dos seus contatos, **Cuidado** avisa acima delas. O Erevos procura isso só no seu celular, e não
bloqueia nada.

Para esconder isso de um contato, abra a conversa dele, toque no nome dela e depois em **Aparecer offline**. Com isso
ativado:

- **Ele não vê você online**, nem que você está digitando, e o seu celular não envia nada a ele enquanto você lê.
- **As mensagens dele ficam ✓** no celular dele, não ✓✓ nem ✓✓✓, enquanto você as lê.
- **Quando você escreve para ele**, você aparece online por dois minutos, e todas as mensagens dele que você leu viram
  ✓✓✓ na hora.
- **Você também não o vê online**, já que o seu celular não pergunta, nem quando ele foi visto por último; e ele não
  recebe nenhum horário seu.

É definido para cada conversa, só neste celular. Desative de novo e ele vê o que você leu na sua próxima olhada no
servidor.

### Nomes e apagar

Abra uma conversa, toque no nome dela e depois em **Renomear** para dar um nome a ela. O nome fica neste celular,
selado com a conversa: o outro celular não o vê. Um nome vazio traz de volta o começo da chave da pessoa, a menos que um
dos seus contatos esteja vinculado a ela: então ela volta a ter o nome dele na próxima vez que o cartão dele abrir,
enquanto o vínculo durar (veja [Contatos](#contacts)).

**O meu nome:** em Configurações → Privacidade e segurança → **O meu nome** podes escolher o nome que os teus contactos veem em vez de um código. É dito cifrado, só aos contactos que aceitaste, e os teus grupos privados também o ficam a saber: aí, quem não é teu contacto aparece como «Nome · 1a2b», com o início da sua chave. Se deste a um contacto um nome só teu (**Renomear**), continuas a ver o teu; o que ele escolheu aparece nos seus **Detalhes** como «Chama-se a si mesmo» e como sugestão no campo de renomear. Cada espaço tem o seu nome, e cada lugar de conversas ocultas também (nas suas configurações, junto a **Receber quando fechadas**): um lugar oculto nunca toma o nome do espaço e começa vazio, e o mesmo nome em dois deles diz a quem vê ambos que são teus. Um nome tem no máximo 40 caracteres.

Toque no nome dela e depois em **Imagem** para dar à pessoa uma imagem da sua escolha, um sinal sobre uma cor, em vez
da desenhada a partir da chave dela. Ou toque em **Foto** (ou **Tirar foto**) para uma foto: cortada em quadrado,
reduzida e redesenhada, para que nada do que ela dizia além da imagem (um lugar, um celular) fique guardado, e depois
selada num arquivo próprio. Ela também fica neste celular, e vai para os backups; **Imagem a partir da chave** traz de
volta a desenhada.

Cada conversa também pode ter a sua própria aparência: toque no nome dela e depois em **Aparência da conversa** para as
mesmas opções de **Aparência** (estilo, tema, cores, tipo de letra, papel de parede, mensagens e o tamanho do texto
delas), só para essa conversa. Um grupo tem **Aparência da conversa** onde o nome dele se abre (num grupo público, em
**⋯**), a Conversa comigo tem no topo{+, e uma conversa no Matrix, XMPP ou Nostr bem no fim, ao lado de **Notificações**}.
Como o nome, ela fica neste celular, selada com a conversa. **Igual ao app** devolve a ela a aparência do app.

Para guardar uma conversa fora do Erevos, toque no nome dela e depois em **Exportar conversa**: as mensagens dela vão
para um arquivo de texto, cada dia sob a sua data e cada mensagem com o horário e quem a escreveu, salvo na pasta que
você escolher (num computador, onde você escolher). O arquivo não é criptografado: qualquer pessoa que o tenha, ou
qualquer app que leia essa pasta, pode lê-lo. Fotos, arquivos e mensagens de voz só são nomeados, e as mensagens que
desaparecem ficam de fora. O que foi importado para a conversa de outro app de mensagens é gravado junto com ela, e cada
mensagem diz de onde veio; uma conversa importada tem **Exportar conversa** também na própria tela. Uma conversa oculta
também pode ser exportada: a pergunta diz primeiro que o arquivo, fora do Erevos, mostra que a conversa existe, e que o
Erevos não pode escondê-lo nem apagá-lo lá.

**Por quê:** uma mensagem que desaparece fica de fora, e uma citação dela também, porque quem a enviou queria que ela
desaparecesse, não que ficasse num arquivo.

Para apagar uma mensagem, toque nela e segure, e toque em **Apagar**. Para apagar todas as mensagens de uma conversa,
toque no nome dela e depois em **Apagar mensagens**. De qualquer forma, o Erevos pergunta onde:

- **Este celular:** só aqui. O outro celular fica com as dele.
- **Os dois celulares:** o celular da pessoa também as apaga, na próxima vez que olhar o servidor. O {=Erevos} dela faz
  isso, mas um app modificado, uma captura de tela ou uma cópia ainda podem guardá-las.

### Apagar e bloquear um contato

Toque no nome de uma conversa e depois em **Apagar contato** para esquecê-lo: a conversa dele sai deste celular, e o
Erevos dá a você uma nova fila no servidor na hora. Os seus outros contatos são avisados discretamente, numa mensagem sem
nada dentro, e de novo 7, 14 e 21 dias depois enquanto não tiverem escrito para a nova; o que eles escreveram para a
antiga nesse meio-tempo ainda aparece por 14 dias. Quem você apagou não é avisado, e nada do que ele envia para lá
aparece. O seu link de contato continua como estava, então ele ainda pode pedir para conversar de novo com esse link,
como solicitação de mensagem, como qualquer pessoa que o tenha.

**Por quê:** todos os seus contatos escrevem na sua única fila, então quem você apaga ainda sabe onde ela está; depois
que ela muda, ele não pode mais escrever para você ali, nem quem enviou o lixo descrito abaixo. O seu link de contato
nomeia uma fila própria, que uma exclusão deixa em paz, então todo link e código QR que você deu continua funcionando.

**Uma fila para cada contato:** num servidor atualizado para isso, cada contato escreve numa fila própria, que só ele
conhece, informada dentro das suas mensagens criptografadas; a fila do seu link de contato fica então só para as
primeiras mensagens. Assim o servidor não consegue saber, pelo destino das mensagens, que dois contatos escrevem para o
mesmo celular, e apagar ou bloquear alguém apaga só a fila dele: a sua própria só muda se ele também a conhecia, como
os contatos de antes disso conhecem, e alguém que veio pelo seu link de contato antes da primeira mudança dela. Os
contatos de antes ganham uma própria por sua vez, alguns de cada vez, discretamente, e um {=Erevos} deles de antes também
a aceita. Essas filas são lidas sem token, para que o token, que nomeia o seu celular, não as ligue entre si; pelo Tor,
oito de cada vez, cada oito em circuitos próprios. Elas ainda são criadas e apagadas com o token, então um servidor que
guarda registros pode ligá-las entre si nesse momento. As conversas ocultas e os computadores conectados mantêm uma
fila para todos, por enquanto. O app web não tem Tor, então enquanto está aberto ele espera em todas as filas dos seus
contatos juntas, a partir de um endereço; com as notificações com o app fechado ativadas, o seu servidor também tem um
endereço de push para todas as filas dos seus contatos (veja [Num iPhone](#iphone)).

- **Bloquear contato**, abaixo dele, faz o mesmo, e também descarta o que ele enviar depois, uma solicitação também.
  **Bloquear**, ao lado de **Recusar**, bloqueia uma solicitação de mensagem: uma solicitação só conhece o seu link de
  contato, então ela muda a sua fila só enquanto o link ainda nomeia essa, como acontece até a sua primeira mudança.
  Quem você bloqueou fica em **Contatos bloqueados** na tela **Adicionar um contato**, com **Desbloquear**. Adicioná-lo de
  novo pelo link dele pede que você o desbloqueie antes; até lá nada o adiciona, {~nem a resposta dele a um convite por
  SMS, nem o link de contato dele|nem sequer o link de contato dele} num grupo. Cada pessoa que escreve pelo seu link de contato pode fazer o celular
  tocar, como qualquer mensagem: **Recusar** ou **Bloquear** detém essa pessoa, **Notificações** → **Em silêncio** na
  conversa dela a silencia sem recusá-la, e **Novo link de contato** detém quem tem o link antigo assim que terminam
  os 14 dias dele.
- **Grupos:** alguém num dos seus grupos ainda pode escrever para você ali. O Erevos diz em quantos vocês estão
  juntos: saia deles, ou peça ao admin para tirá-lo.
- **Quando o servidor não está acessível**, a fila muda assim que ele responde, e até lá nada do que ele envia aparece.
- **As mensagens agendadas** que você tinha para ele são retiradas do servidor, na hora ou assim que ele responder, para
  que nunca saiam.
- **Lixo:** quando a sua fila se enche do que não é para ninguém aqui, o Erevos dá a você uma nova do mesmo jeito e
  avisa, no máximo uma vez por dia. Quando o lixo enche a fila que o seu link de contato nomeia, você ganha um novo
  link em vez disso. Uma enxurrada de solicitações de mensagem inventadas também conta como lixo, enquanto um lote de
  solicitações reais ainda chega.
- **Novo link de contato**, em **Meu link** na tela **Adicionar um contato**, dá a você um novo link: os links e códigos QR
  que você deu antes funcionam por mais 14 dias, e depois não mais. Os seus contatos não são afetados. Se o servidor
  perder a fila que o seu link nomeia, você ganha um novo link do mesmo jeito, mas os que você deu antes param de
  funcionar na hora.
- **Link para um site**, ao lado, nas conversas do espaço, dá a você um link para pôr numa página web, como sua página
  de contato, com o nome que escolher. Ele abre uma página que oferece o {=Erevos} a quem ainda não o tem, no Android, num
  iPhone ou num computador, e depois adiciona você. Qualquer pessoa que o veja pode escrever para você, então o que
  enviar chega como solicitação de mensagem, que você aceita, recusa ou bloqueia. Não dá lugar no seu servidor e vale
  enquanto valer seu link de contato: **Novo link de contato** também o anula.
- Os **Links com nome**, em **Meu link**, nas conversas do espaço, são para um anúncio, um clube ou um site. Toque em **Novo
  link com nome** e diga para que é: esse nome só você vê. Cada um tem uma identidade própria, então duas pessoas com dois deles
  não conseguem saber que você é a mesma pessoa, nem quem tem um deles e o seu link de sempre. Abra um para compartilhar,
  mostrar o código QR ou apagar. Quem escrever com ele chega como solicitação de mensagem, que diz por qual link veio. O
  {=Erevos} nunca dá a essa pessoa seu nome nem seu número, e por essa conversa não há grupo nem apresentação com ela. **Apagar o
  link** acaba com ele na hora para todos que o têm: as conversas que vieram por ele ficam, e seus outros links também. Se
  alguém que você já tem escrever por outro link seu, não é aceito, para não revelar que é você; o link avisa. O que ainda pode
  entregar você: o que você escreve, o endereço do seu servidor, que está em cada link, se pouca gente o usa, e no SPEED uma chamada ou
  uma conversa aberta, que mostra a cada um seu endereço de internet. Quem cuida do seu servidor pode saber que os links são
  do mesmo celular. Se você mudar de servidor, eles param de funcionar.
  Duas dessas conversas movidas para a mesma posição oculta dividem a fila dela, e a partir daí dá para saber que são da mesma pessoa.
- **Num computador conectado** isso vai para o celular, que também o apaga ou bloqueia e muda as filas dele, também as
  do computador. O celular guarda quem está bloqueado e avisa o computador: adicioná-lo ali pelo link dele também pede
  que você o desbloqueie, e **Desbloquear** o desbloqueia no celular também.
- **Nas conversas ocultas** só as filas daquela posição mudam, a fila de toque dela na hora, para que quem você apagou
  não possa mais fazer o celular tocar. Nada do espaço ou das outras posições muda.

O **Apagar** do cartão de contato (veja [Contatos](#contacts)) tira só o cartão, não a conversa. Um backup feito antes
de uma exclusão ou de um bloqueio traz esse contato de volta: apague-o ou bloqueie-o de novo depois de restaurá-lo.
Depois de restaurada, a sua fila diz que é mais nova do que qualquer uma que os seus contatos conheçam, e cada um é
avisado de novo, para que todos escrevam onde você lê.

### O menu de uma mensagem

Toque e segure uma mensagem para abrir o menu dela: as reações no topo, depois o que você pode fazer com ela.

- **Reações:** toque numa, ou em **+** para mais. Ela aparece abaixo da mensagem nos dois celulares, a sua destacada;
  toque nela de novo para retirá-la. Cada um de vocês tem uma reação numa mensagem. Ela vai na hora, ou não vai:
  quando nem o servidor nem o celular da pessoa por perto podem pegá-la, nada muda.
- **Responder:** a sua próxima mensagem responde a ela, e a mostra citada acima das suas palavras, nos dois celulares.
  Toque na citação para ir à mensagem que ela responde; **✕** a descarta. Um Erevos de antes disso mostra a resposta
  sem a citação.
- **Responder no tópico:** responde-lhe num tópico, como num grupo: o tópico aparece sozinho, com **Tópico** no topo, e o
  que enviar ali responde-lhe. Sob uma mensagem com respostas, **n respostas no tópico** abre-o; Voltar mostra de
  novo toda a conversa. Um Erevos anterior mostra cada resposta com a sua citação.
- **Encaminhar:** envia uma cópia dela para outra conversa: escolha um contato, ou um grupo. As palavras, a figurinha
  ou o lugar dela vão de novo, uma enquete como uma nova sem respostas ainda, e o som de uma mensagem de voz ou os
  bytes de uma foto ou arquivo são enviados de novo, criptografados com uma chave nova, para que nada ligue a cópia à
  mensagem de onde ela veio. A cópia diz **Encaminhada** abaixo dela, não de onde; um Erevos de antes disso a mostra
  sem isso. Uma mensagem que desaparece não é encaminhada, e das conversas ocultas uma mensagem só vai para as mesmas
  conversas ocultas.
- **Favoritar:** marca-a como favorita, só neste celular, para encontrá-la de novo: **Mensagens favoritas** no menu da
  tela inicial as lista de todas as suas conversas, e os detalhes de uma conversa listam as dela. Um toque vai para a
  mensagem. As mensagens favoritas das conversas ocultas só aparecem nos detalhes das conversas delas.{~ }{-{~As }}{+As conversas do
  Matrix, XMPP e Nostr, e as }{~conversas por SMS}{+,}{~ também têm **Favoritar**, guardado criptografado só neste celular: as
  **Mensagens favoritas** de uma conversa listam as dela, e as da tela inicial as listam com todas as outras, cada uma
  abrindo sua conversa na mensagem. Nessas conversas, segurar uma foto, um vídeo, uma mensagem de voz, um arquivo ou a
  imagem de um MMS também oferece **Salvar na Coleção**, e segurar uma figurinha ou foto que chegou oferece
  **Adicionar às minhas figurinhas**; o seletor de figurinhas do SMS também oferece as suas, para enviar como MMS.}
- **Fixar:** fixa-a no topo da conversa, nos dois celulares; qualquer um de vocês pode **Desafixar**. Com mais de uma
  fixada, aparece a mais recente; toque nela para ir até ela, e a seguinte aparece.
- **Copiar:** põe as palavras dela na área de transferência, para colar em outro app. No Android a cópia é marcada
  como privada, então o aviso do celular sobre ela não mostra as palavras, mas qualquer app que leia a área de
  transferência pode lê-las. O que você copiou no Erevos sai da área de transferência depois de um minuto, e quando o espaço é bloqueado, se ainda for o que ela guarda.
- **Selecionar:** escolhe esta mensagem, e um toque em outras as acrescenta; uma barra oferece então **Copiar**, que põe
  todas as palavras delas num só texto com a hora e o autor de cada uma, **Encaminhar**, que as envia para uma conversa,
  e **Apagar**, que pergunta uma vez antes de apagá-las. **Voltar** para de escolher.
- **Editar:** para uma mensagem sua, até um dia depois de enviá-la. As palavras dela vão para o campo em **Editar
  mensagem**: mude-as e envie, ou **✕** para deixá-la como estava. Os dois celulares mostram as palavras novas, com
  **Editada** ao lado do horário. Só se editam palavras, não uma figurinha, um lugar, uma enquete, uma mensagem de voz,
  uma foto ou um arquivo, nem palavras que você encaminhou. Uma que ainda aguarda para ir vai com as palavras novas,
  sem marca; uma enviada para mais tarde não é editada. A edição vai na hora, ou não vai, como uma reação, e os seus
  dispositivos conectados também a mostram. Um Erevos de antes disso mantém as palavras antigas.
  **Por quê:** um dia é tempo suficiente para corrigir um erro, e ninguém pode mudar o que disse dias atrás. A marca
  mostra que as palavras não são as primeiras.
- **Encerrar enquete:** para uma enquete sua: nenhum voto a mais conta, e os resultados finais aparecem. Um Erevos de
  antes disso ainda a vê aberta, e um voto enviado naquele momento pode contar só em alguns celulares.
- **Apagar:** neste celular, ou nos dois, como acima.

As reações, respostas, mensagens fixadas e edições viajam dentro da criptografia, como as mensagens.

- **Toque duplo:** dois toques rápidos em uma mensagem enviam sua reação rápida, no começo um coração, e mais dois a retiram. Escolha
  outra, ou nenhuma, em **Configurações** → **Aparência**.
- **Ler em voz alta:** uma voz do celular ou do computador lê a mensagem. Só é usada uma voz guardada no aparelho, nunca uma que pergunte a um servidor;
  sem ela, o Erevos avisa, e no Android **Adicionar uma voz** abre a tela do celular onde ela é baixada.
- **Mensagens longas** aparecem dobradas, com **Mostrar mais** embaixo.

### Como as palavras aparecem

As marcas digitadas em volta das palavras mudam como elas aparecem, em conversas e grupos, como no WhatsApp e no Signal:
\`*negrito*\`, \`_itálico_\`, \`~riscado~\`, uma palavra entre crases como código (três crases em volta de linhas para
um bloco de código) e \`||palavras||\`, escondidas atrás de uma barra cinza até você tocar, na tela, na linha da tela
inicial e numa citação (ali como ▒▒▒).

- **Só em volta de palavras:** uma marca vale quando começa uma palavra e termina uma, então \`2*3*4\`,
  \`snake_case\` e endereços da web ficam como estão. Negrito, itálico e riscado ficam numa linha só.
- **Os outros veem as marcas:** um Erevos de antes e outros apps mostram as palavras com as marcas, como digitadas.
- **Foto escondida:** em **+**, **Foto escondida** envia uma foto que aparece borrada na conversa, nas conversas com
  contatos e nos grupos, até você tocar nela, e aí ela abre sozinha. Em **Mídia, links e arquivos** ela também
  aparece borrada. Um Erevos de antes a mostra como qualquer foto.
- **Foto de visualização única:** em **+**, **Foto de visualização única** envia uma foto que nunca aparece na
  conversa, nas conversas com contatos e nos grupos. **Câmera, visualização única** envia do mesmo jeito uma que você
  tira na hora. Quem a recebe toca nela e a vê uma vez, sozinha, sem capturas de tela onde o telefone o permite; ao
  fechar, o {=Erevos} apaga-a do telefone dessa pessoa, e a conversa diz **Foto vista uma vez**. Não pode ser
  reencaminhada{~, guardada nem posta na Coleção| nem guardada}, e o seu próprio telefone apaga-a assim que chega. Nada impede uma
  câmera apontada para a tela, e um Erevos anterior a mostra como foto escondida.
- **Mensagem de voz de audição única:** em **+**, **Voz de audição única** faz com que a sua próxima mensagem de voz
  só possa ser ouvida uma vez, nas conversas com contatos e nos grupos; toque de novo para as enviar como de costume.
  Mantenha o microfone premido como sempre. Na conversa não mostra duração nem onda, só **Mensagem de voz de audição
  única**. Quem a recebe toca nela e ouve-a uma vez; quando termina ou para, ou a conversa fecha, o {=Erevos} apaga-a
  do telefone dessa pessoa, e a conversa diz **Mensagem de voz ouvida uma vez**. Não pode ser reencaminhada{~, guardada
  nem posta na Coleção| nem guardada}, e o seu próprio telefone apaga-a assim que chega. Nada impede outro telefone
  junto ao altifalante, e um Erevos anterior mostra-a como ficheiro de som.
- **Mensagem em papel:** em **+**, **Em papel** transforma suas palavras para um contato num código QR,
  criptografado de ponta a ponta como qualquer mensagem da conversa, para imprimir, guardar como imagem ou mostrar numa
  tela, e levar em mãos onde não há internet. Só o {=Erevos} da pessoa abre, a partir de uma foto, em **Contatos** →
  **⋯** → **Ler uma mensagem em papel**, e ela aparece na conversa; que chegou, você fica sabendo quando o telefone
  dela alcançar um servidor. Quem encontrar o papel não consegue ler. Algumas centenas de letras no
  máximo; não a partir de conversas ocultas, e é feita no celular, não num dispositivo ligado.
  Para uma impressora barata ou um papel que pode amassar, **Em 2 códigos** (até 4, conforme o tamanho) coloca o mesmo
  em códigos menores que são lidos com mais segurança, em qualquer ordem: de uma foto de todos ou um depois do outro.
- **Mensagens num pendrive:** em **+**, **Num pendrive** escreve tudo o que espera por um contato, também fotos,
  mensagens de voz e arquivos, num arquivo criptografado de ponta a ponta, numa pasta que você escolhe a cada vez: um
  pendrive, um cartão de memória. Entregue em mãos onde não há internet. Só o {=Erevos} da pessoa abre, em
  **Contatos** → **⋯** → **Abrir mensagens de um arquivo**. As mensagens continuam esperando na sua conversa e vão
  sozinhas assim que houver um caminho, e aparecem uma vez só, chegue o que chegar primeiro: um pendrive perdido não
  perde nada. Se nunca houver um caminho, um arquivo escrito de volta diz quais chegaram, e essas não esperam mais.
  Ejete o pendrive antes de tirar: de um arquivo cortado nada abre. Quem encontrar não consegue ler, mas vê que contém
  mensagens criptografadas, quantas e de que tamanho. Se a pessoa ainda não respondeu, quem já tem o seu código de
  contato também consegue saber que vem de você. Cerca de 400 mensagens no máximo num arquivo, e não a partir de
  conversas ocultas, grupos ou um dispositivo ligado.

**Por quê:** uma marca digitada nas palavras viaja nelas, dentro da criptografia, sem nada ao lado que a distinga.

### Mensagens temporárias

Abra uma conversa, toque no nome dela e depois em **Mensagens temporárias** para escolher quanto tempo as novas
mensagens dela duram depois de lidas: 5 minutos, 1 hora, 1 dia ou 1 semana. Para fazer só a próxima mensagem
desaparecer, toque no cronômetro ao lado do campo de mensagem (ou em **Mensagem temporária** em **+**, ou em
**Temporária** no menu da seta de enviar): **Desaparece 1 hora depois de lida** aparece sobre o campo. Toque no tempo
para escolher outro, ou em **✕** para desativar. Vale para a próxima mensagem que você enviar: palavras, uma mensagem
de voz, uma foto ou arquivo, uma figurinha, um lugar ou uma enquete, agora ou mais tarde.{~ Um SMS não pode desaparecer:
enviado como SMS, ele fica nos dois celulares (o Erevos avisa antes), e o cronômetro volta a ficar desativado.} O tempo
dela começa quando o outro celular a mostra na tela, e a sua cópia começa quando o celular da pessoa avisa (**✓✓✓**).
Cada mensagem diz quando desaparece. O outro celular fica sabendo da configuração da conversa na próxima vez que olhar
o servidor, e qualquer um dos celulares pode mudá-la: a mudança mais recente vale. As mensagens que já estão na conversa
ficam.

- **Até ser lida**, uma mensagem temporária fica nos dois celulares, selada como o resto. Se o {=Erevos} da pessoa nunca
  disser que a leu, a sua cópia fica.
- **Enquanto o Erevos está fechado:** uma mensagem cujo tempo chegou é apagada quando a conversa abrir de novo. Até lá
  ela fica no celular, selada como o resto.
- **Não é uma garantia:** o {=Erevos} da pessoa as apaga, mas um app modificado, uma captura de tela ou uma cópia ainda
  podem guardá-las.

### Bloquear capturas de tela

Abra uma conversa, toque no nome dela e depois em **Bloquear capturas de tela**: no Android, nenhum dos dois celulares consegue fazer captura nem gravação de tela da conversa enquanto ela aparece, e os apps recentes a mostram em branco. O outro celular fica sabendo com a sua próxima mensagem, e qualquer um de vocês pode desativar de novo: vale a mudança mais recente. A conversa avisa quando a outra pessoa muda.

**Por quê:** o que você escreve fica entre vocês dois, a não ser que alguém queira copiar de propósito.

- **Só no Android:** o {=Erevos} em um iPhone, em um computador, em um navegador ou no Sailfish não consegue bloquear capturas de tela, e a conversa avisa isso lá.
- **Não é garantia:** uma foto da tela tirada com outra câmera, ou um app modificado, ainda guarda a conversa.
- **Avisar de capturas de tela,** no mesmo lugar, não bloqueia nada: quando um de vocês faz uma captura da conversa, a conversa diz isso aos
  dois. Só o Android 14 ou mais novo consegue avisar, e só de uma feita com os botões do celular. Então não haver aviso não promete nada.

### Notificações desta conversa

No Android, abra uma conversa, toque no nome dela e depois em **Notificações**; num grupo, toque no nome dele (num grupo
público, em **⋯**) e depois em **Notificações**. **Em silêncio** por 8 horas, 1 semana ou **Sempre**: as mensagens dela
não tocam nem mostram notificação, então o ícone do Erevos também não as conta; a lista continua mostrando, com um sino
riscado, e as chamadas continuam tocando. **Som das mensagens**, **Toque das chamadas de voz** e **Toque das chamadas de
vídeo** dão a ela um som próprio para cada um dos três (as chamadas de vídeo tocam como as de voz até você escolher
outro), da própria lista de sons do Android, ou **Sem som**. Nos detalhes de uma conversa a linha diz então **Em
silêncio até** e a hora, ou **Sons próprios**.

**Como avisa você:** **Urgente** desce sobre a tela, toca também nas horas de silêncio e pede para passar o Não
perturbe, onde o celular permite; **Importante** desce sobre a tela e toca nas horas de silêncio; **Normal** segue as
configurações do app; **Silencioso** mostra a notificação sem som; **Só na lista** fica silenciado para sempre. As
**Horas de silêncio** ficam em **Configurações** → **Notificações** → **Em segundo plano**: a partir das 22:00, das 23:00 ou da
meia-noite, uma mensagem não toca, a menos que a conversa seja Urgente ou Importante; as chamadas tocam. O Android
pergunta se o Erevos pode mostrar notificações assim que você tem um primeiro contato, ou quando chega a primeira mensagem ou chamada, não na primeira abertura.
Urgente e Importante tocam com o som próprio deles, não com um escolhido para a conversa.

**Dentro do Erevos:** com uma conversa aberta, uma mensagem em outra conversa do espaço mostra no alto uma faixa por
alguns segundos, com quem escreveu, **Nova mensagem** (nunca as palavras dela) e **Responder**, que abre essa conversa.
Nunca para conversas ocultas, nem para uma conversa silenciada.

**Por quê:** uma conversa em silêncio continua contando na lista, para que nada do que chegou se perca: só o celular
para de chamar você até ela. Os sons dela ficam só neste celular, com a conversa nos dados criptografados do espaço,
porque cada celular tem os próprios sons: um dispositivo conectado guarda os dele, e o outro celular não sabe nada
deles.

- **Nas conversas ocultas** não há níveis, e o primeiro som próprio pergunta antes: quem estiver perto e ouvir pode saber
  qual conversa é, mesmo com o celular bloqueado. O aviso continua sem dizer nome, e o Android o guarda como um sem som.
  A escolha fica cifrada, dentro das conversas ocultas.{+ O
  mesmo vale para as conversas das contas próprias de Matrix, XMPP e Nostr de uma posição oculta: em silêncio, elas não
  dizem nada, nem “Nova mensagem”.}
- **Um espaço fechado, e as conversas ocultas fechadas sem “Receber quando fechadas”,** não sabem em que conversa chegou
  uma mensagem, então avisam dela como dizem as configurações do app.
- **Só no Android** por enquanto: o app web avisa de cada conversa como dizem as configurações dele.

**Responder pela notificação** (Android): a notificação nunca diz quem escreveu. Dê a uma conversa um sinal que só você conhece, 🌻 por exemplo, e ela
ganha uma segunda notificação, silenciosa, com esse sinal e **Responder**; o Android pede o bloqueio do celular antes de aceitar sua resposta. Nunca para
conversas ocultas, nem para uma conversa trancada com um PIN.

### Mensagens de voz

Na conversa de um contato, sem nada digitado, toque e segure o microfone no fim da barra de mensagem enquanto fala, e
solte para enviar; deslize para a esquerda antes de soltar para descartá-la. Um toque de menos de um segundo é tomado
como engano e não envia nada. Depois de um minuto ela é enviada sozinha. Na primeira vez, o Android pergunta se o
Erevos pode usar o microfone: ele só grava enquanto você o segura. Com o TalkBack, toque nele uma vez para começar e
de novo para enviar. Toque numa mensagem de voz para ouvi-la, e toque de novo para parar. As mensagens de voz têm as
mesmas marcas que o resto, e seguem a configuração de mensagens temporárias da conversa.

**Travar, e ouvir antes:** enquanto você segura o microfone, deslize para cima até o cadeado, e ele continua gravando
com o dedo levantado. Depois toque na seta para enviar, em **Cancelar** para descartar, ou em **Parar** para ouvir
antes: ela espera acima da barra de mensagem com **Ouvir** e **Enviar**, e o ✕ a apaga. Fica só na memória enquanto
essa conversa está aberta, e uma nova gravação toma o lugar dela. O walkie-talkie envia enquanto você fala, então não
tem Parar.
Um minuto é o máximo: o relógio fica vermelho nos últimos dez segundos, e no minuto ela para e espera do mesmo jeito,
nunca enviada sozinha. Sair da conversa enquanto grava a descarta sem enviar.

**Comandos rápidos:** digite **/** na barra de mensagem vazia e uma lista se abre: **/localização**, **/lembrete**,
**/enquete**, **/saída** e **/temporária**. Digite algumas letras para filtrar e toque em um para abrir o que ele nomeia,
como no painel **+**. O comando em si não envia nada. As palavras seguem o idioma do app, e as palavras em inglês também
funcionam.

**Mudar minha voz:** nos detalhes da conversa com um contato, **Mudar minha voz** envia suas mensagens de voz nessa
conversa **Mais grave** ou **Mais aguda**, com a mesma duração. Seu telefone muda o som antes de a mensagem sair,
então sua própria voz nunca sai dele; se a mudança falhar, a mensagem não é enviada. Só o seu telefone conhece o
ajuste. Deixa sua voz difícil de reconhecer de ouvido, mas alguém com a gravação e tempo poderia desfazer parte. No
Android 10 e posteriores, e em navegadores que fazem Opus sozinhos (WebCodecs); o walkie-talkie mantém sua voz.

**Em palavras:** segure uma mensagem de voz, no chat de um contato ou em um grupo, e escolha **Em palavras**: o
telefone escreve o que foi dito, para você ler ou copiar. Na primeira vez ele baixa um modelo de voz de 268 MB, quando
você disser, do próprio servidor do Erevos, que vê o seu endereço como em qualquer download; depois tudo é feito no
seu telefone, e nem o som nem as palavras dele saem do aparelho. Entende cerca de cem idiomas, entre eles o grego, e
reconhece o que está sendo falado. Quando o confunde com outro, escolha-o em **Idioma falado**: não precisa de outro
download, as palavras são escritas de novo, e fica assim até você escolher **Automático** outra vez. Pode errar, e as
palavras não são guardadas. **Apagar o modelo de voz**, logo abaixo, libera o espaço. Só no Android, e precisa de um
telefone com cerca de 2 GB de memória livre, pois enquanto escreve ocupa cerca de 1,5 GB; se falhar, a próxima tentativa
abre o modelo de novo. Onde ninguém fala, em silêncio ou ruído, não escreve nada, em vez de palavras que ninguém disse.

**Fale para escrever:** toque no microfone ao lado do campo da mensagem, em um chat ou em um grupo, e escolha **Fale para escrever**: a partir daí, segurar o microfone escuta em vez de gravar uma mensagem de voz, até você escolher **Mensagem de voz** no mesmo menu. Fale; toque em **Pronto**, e suas palavras são escritas no campo, para você mudar antes de enviar. Usa o
mesmo modelo de voz de **Em palavras**, baixado uma vez quando você diz, e tudo é feito no seu celular: nem sua voz
nem as palavras dela saem dele, e o som não é guardado. Ouve por até dois minutos e pode errar. Só no Android. Aqui
**Idioma falado** é uma escolha à parte, para o que você fala. Cada espaço guarda as próprias escolhas, e as conversas
ocultas dele também.

**Traduzir:** segure uma mensagem, no chat de um contato ou em um grupo, e escolha **Traduzir**: o seu celular traduz
para o seu idioma, ou para o inglês, para você ler ou copiar, entre grego, inglês, alemão, espanhol, francês e
italiano. Ele adivinha o idioma da mensagem; toque em outro em **De** ou **Para** para mudar qualquer um dos dois. Na
primeira vez para um idioma ele baixa os modelos de tradução dele, de 60 a 95 MB cada, quando você mandar, do próprio
servidor do Erevos, que vê o seu endereço como em qualquer download; dois idiomas que não são o inglês passam pelo
inglês, com um modelo para cada. Depois tudo acontece no seu celular, e nem a mensagem nem a tradução saem dele. Os
modelos são OPUS-MT, da Universidade de Helsinque (CC-BY 4.0). Pode errar, e a tradução não é guardada. **Apagar os
modelos de tradução**, embaixo, libera o espaço. Só no Android.

**Por quê:** no Android 10 e posteriores, no app web e num computador, uma mensagem de voz é Opus a 32 kbit/s, cerca de
240 KB por minuto, como Telegram, Element e Conversations as enviam: tão clara quanto a fala pode ser. No Android 9 e
anteriores, e no Safari antes do iOS 18.4 e do macOS 15.4, é AAC a 64 kbit/s, cerca de 480 KB por minuto. Mais do que
isso não se ouviria numa voz, mas seria mais lento de enviar, sobretudo por Bluetooth. Todo Erevos reproduz os dois: o
Safari antes do 18.4 reproduz Opus depois que o Erevos o reempacota para ele, e onde um navegador não pode reproduzir
um, o Erevos avisa.

- **Pelo servidor, ou por perto,** criptografadas de ponta a ponta como as palavras, em vários pedaços. Ninguém no meio
  pode ouvi-las, mas pelos pedaços o servidor, ou quem estiver escutando por perto, consegue saber que algo longo foi
  enviado, e mais ou menos de que duração. Por perto elas só vão para o celular de um contato que se sabe estar perto.
- **No celular**, cada som fica num arquivo próprio, selado com uma chave própria, que só o histórico selado da
  conversa guarda. Quando a mensagem some, apagada, desaparecida ou por ser a mais antiga, o arquivo dela também some.
  Quantos desses arquivos há, e os tamanhos deles, mostram mais ou menos quantas mensagens de voz o celular guarda, em
  todos os espaços juntos, não em qual.
- **Enquanto toca**, o som fica desselado no cache do Erevos, e é apagado assim que para. Se o Erevos for fechado
  enquanto grava ou toca, o que sobrou é apagado na próxima vez que uma conversa abrir.

**Continua tocando:** saia da conversa enquanto uma mensagem de voz toca, e ela continua, com uma barra pequena para pausar, mudar a velocidade
ou parar. Enquanto você grava, o botão de pausa para por um momento e segue na mesma mensagem. Uma gravação interrompida porque você saiu
da conversa espera lá, só na memória, para ouvir ou enviar. Nas conversas ocultas as duas coisas terminam com a conversa.

### Fotos e arquivos

Na conversa de um contato, toque em **+** ao lado do campo de mensagem, que abre onde estava o teclado, e depois em
**Foto** para escolher uma das fotos do celular, **Câmera** para tirar uma, ou **Arquivo** para qualquer outra coisa,
até 200 MB. Abaixo deles, **Qualidade da foto** define como as fotos vão, e o Erevos se lembra disso:

- **Original** (o padrão): a foto exatamente como era, em tamanho real, sem perda de qualidade. Só o que ela diz além
  da imagem é retirado: onde foi tirada, o celular, a hora, as miniaturas. O nome dela é só "photo".
  Uma foto enviada com **Arquivo** (JPEG, PNG, GIF ou WebP, até 64 MB) também vai sem isso, com o próprio nome; para um
  arquivo HEIC ou AVIF, ou maior, o Erevos pergunta antes, pois não consegue tirá-los dele.
- **90%** e **75%:** uma foto nova, menor, mais rápida de enviar, que não diz nada além da imagem.

O que você envia aparece na hora na conversa, com a parte que já foi enviada. Continua mesmo que você saia da conversa, e mostra quanto já foi quando você a abre de novo, exceto nas conversas ocultas que fecharam.
As fotos e os arquivos da pessoa de até 32 MB chegam sozinhos; toque num maior para baixá-lo.
Ele continua chegando mesmo que você saia da conversa, e mostra quanto já veio quando você a abre de novo. Nas conversas ocultas ele para quando elas fecham, e o próximo toque continua dali.
Até a foto chegar, o lugar dela mostra-a pequena e desfocada: essa pequena imagem veio dentro da mensagem
criptografada. Uma foto escondida e uma foto de visualização única não a têm, nem a de um Erevos mais antigo.
Toque numa foto para
vê-la na tela inteira, com o tamanho dela: dois dedos ou um toque duplo a ampliam, um dedo a move enquanto está
ampliada, e um toque esconde ou mostra o que há em volta. Toque num arquivo para salvá-lo. O Erevos gira com o
telefone enquanto **Girar automaticamente** estiver ativado nele, e uma foto vista sozinha gira mesmo quando está
desativado. **Salvar** põe uma cópia numa pasta que você escolhe na primeira vez, e **Salvar em outra pasta** a muda.
Fotos e arquivos têm as mesmas marcas que o resto, e seguem a configuração de mensagens temporárias da conversa.

- **Abrir com outro app:** um arquivo que não é foto tem também **Abrir**, no Android: o app do celular para o tipo
  dele, um leitor de PDF por exemplo, lê da memória do Erevos, sem que fique uma cópia no celular, e o link é solto
  quando o próximo arquivo abre ou o espaço é bloqueado. O Erevos pergunta antes, pois esse app está fora do Erevos e da
  criptografia dele, e nunca abre assim páginas web, desenhos nem pacotes de apps, que poderiam acessar a internet fora
  do Tor: salve esses em vez disso.
- **Como eles viajam:** cada arquivo é criptografado no celular com uma chave própria, em pedaços todos do mesmo
  tamanho, e posto no seu servidor. Só o lugar onde estão os pedaços e a chave vão para o contato, criptografados de ponta
  a ponta. O celular dele pega os pedaços pelo próprio servidor, para que o seu servidor nunca veja o endereço do celular
  dele, confere cada pedaço, e depois os apaga do servidor. Os pedaços que ninguém pega são apagados depois de 14 dias.
- **O que o servidor vê:** quantos pedaços há e o tamanho deles, então mais ou menos o tamanho do arquivo, e quando. Não
  o que ele é nem para quem é.
- **Um arquivo vai como está,** com o que quer que diga por dentro: o autor de um documento, ou o lugar e o celular de
  uma foto se você a enviar com **Arquivo**. Envie fotos com **Foto**.
- **No celular**, cada arquivo fica nos seus pedaços, como viajou, selado com uma chave própria, que só o histórico
  selado da conversa guarda. Quando a mensagem some, os pedaços dela também somem. Quantos pedaços há mostra mais ou
  menos quanto o celular guarda, em todos os espaços juntos, não em qual. Uma foto é mostrada a partir da memória,
  nunca gravada desselada. O seletor de fotos do celular entrega uma cópia no cache do Erevos, apagada depois de lida,
  e uma foto tirada aqui não fica nas fotos do celular.
- **Salvos**, fotos e arquivos ficam fora do Erevos, sem selo: qualquer pessoa com o celular pode abri-los.
- **Só pelo servidor:** os arquivos precisam do armazenamento de arquivos dele, mesmo quando o contato está perto. Um
  servidor mais antigo que esta versão não aceita arquivos: atualize-o.
- **Várias fotos juntas:** escolha até 20, ou compartilhe com o Erevos de outro app, e elas aparecem primeiro em uma folha: escreva algo junto, tire
  uma, adicione outra e envie como um bloco, com as palavras embaixo. Cada uma continua sendo uma mensagem própria.
- **Mudar uma foto antes de enviar:** **Cobrir** põe uma caixa toda preta sobre um rosto, um nome ou um número, e nada
  do que está embaixo sai do celular. **Encontrar os rostos**, no Android, procura no próprio celular e pode deixar passar um virado ou pequeno, então
  olhe a foto inteira. Há também **Cortar** e **Desenhar**.
- **Um vídeo,** no Android, pode ser cortado para uma parte ou ficar menor antes de ir, só no celular.
- **Digitalizar um papel** (Android), em **+**: fotografe uma página, ponha os quatro cantos na borda se o Erevos não a encontrou, e
  envie uma ou mais páginas em PDF. Tudo é feito no celular.

### Mais em +

Em **+** há mais para enviar do que fotos e arquivos (o rostinho no fim do campo de mensagem também abre as
figurinhas):

- **Figurinha:** uma das 576 figurinhas embutidas no Erevos, em 24 conjuntos de 24 (entre eles **Luas**,
  **Cachorros**, **Grécia**, **Frases** e **Gostosuras**), desenhadas pelo próprio celular: só o nome dela viaja, então
  nada é baixado nunca. Um Erevos de antes disso mostra o emoji dela no lugar. Todas, menos as frases e as gostosuras,
  se mexem um pouco por alguns segundos quando chegam e quando são tocadas, e depois param; com a configuração de
  reduzir movimento do celular ativada, ficam paradas. As frases aparecem no idioma do app.
- **Cutucar:** envia a figurinha do sino como uma cutucada, criptografada de ponta a ponta como qualquer mensagem.
  Embaixo, a conversa diz **Você cutucou NOME** ou **NOME cutucou você**, e o telefone da outra pessoa vibra duas vezes
  ao chegar enquanto o {=Erevos} aparece, a não ser que a conversa esteja silenciada. No máximo uma a cada 10 segundos. Um
  Erevos de antes mostra o sino.
- **Como imagem:** numa conversa de outra rede que só aceita imagens, uma figurinha embutida vai no lugar como a imagem
  dela: 512 por 512 com fundo transparente, desenhada no seu celular ou computador a partir das mesmas formas, parada,
  com as palavras dela no idioma do app. Nada é baixado para fazê-la.
- **Minhas**, entre as figurinhas, guarda as que você faz com fotos. **Nova figurinha a partir de uma foto** corta uma
  em quadrado, a reduz (512 por 512, cerca de 100 KB no máximo) e mantém só a imagem dela, nada de onde nem com o que
  foi tirada. Ela fica selada no espaço, ou nas conversas ocultas onde foi feita, e só aparece ali, até 100 delas;
  segure uma para apagá-la. Como o resto, ela vai para um backup, selada, e nunca para os outros dispositivos da
  conta. Ela vai como vai uma foto, criptografada de ponta a ponta pelo servidor, marcada como figurinha, para aparecer
  sozinha sem balão; um {=Erevos} de antes disso a mostra como foto. Segure uma figurinha que alguém enviou a você e
  toque em **Adicionar às minhas figurinhas** para guardá-la.
- **Localização** (no Android): envia onde você está, uma vez, como um lugar. Na primeira vez, o Android pergunta se o
  Erevos pode usar a localização. O celular procura de todos os jeitos que tem ao mesmo tempo: por satélite, quando você
  permitiu a localização precisa, e pela localização de rede dele, o que em muitos celulares pergunta ao Google ou ao
  fabricante do celular. Uma folha se abre na hora e diz que está procurando; em lugares fechados, onde os satélites mal
  aparecem, isso pode levar até um minuto. Quando nada chega a tempo, ele oferece o lugar que o celular encontrou nos
  últimos dez minutos, dizendo há quanto tempo, ou diz por que nenhum foi encontrado, com **Tentar de novo** e a tela do
  celular que muda isso. O Erevos só olha quando você toca, mostra o lugar antes de ele ir, e não segue você depois. A
  mensagem leva só as coordenadas, criptografadas de ponta a ponta. **Mostrar no mapa**, num celular, abre embaixo o mapa do
  próprio Erevos, o guardado no celular; se nenhum tem o lugar, ele diz, e nada é pedido ao servidor antes de você
  tocar em **Encontrar um mapa**: isso traz a lista inteira de mapas do servidor, nunca o lugar, e oferece o mapa que o
  tem, com o tamanho, que vem com **Baixar**. Toque nesse mapa e ele enche a tela: um dedo o move, dois que se juntam ou se afastam o aproximam ou afastam, como **+** e **−**, e **Voltar ao local** põe o local de novo no meio. **Abrir no mapa**
  entrega o lugar ao seu app de mapas, que pode carregar o mapa dele da internet. Um Erevos de antes disso mostra as
  coordenadas como palavras.
- **Cartão de contato:** envia um contato dos contatos do seu celular como cartão, com nome, números e endereços de
  e-mail, criptografados de ponta a ponta. A outra pessoa vê o cartão com **Adicionar aos contatos**; um Erevos de antes
  disso o mostra como palavras. Nas conversas ocultas você escolhe só entre os contatos guardados no lugar oculto, nunca
  os do celular.
- **Enquete:** uma pergunta com duas opções ou mais, até 12, e, com **Mais de uma resposta**, mais de uma para
  escolher. Toque numa opção para escolhê-la, de novo para retirá-la; cada opção mostra quantos a escolheram, e quem.
  Os votos viajam dentro da criptografia, como as reações. Um Erevos de antes disso mostra a pergunta e as opções dela
  como palavras, para responder com palavras.
- [~] **Pedido de pagamento** (pedido por outro app, como o Fasouli): um valor e para quê, como cartão. Quem recebe toca
  **Pago** quando pagar, e o seu telefone fica sabendo; não dá para desfazer. Depois **Marcar no Fasouli**, no Android,
  marca como recebido lá. O Erevos não move dinheiro nem conhece bancos: o cartão só diz o que foi pedido. Só em
  conversas com um contato, nunca nas ocultas. Um Erevos anterior mostra o valor como texto.

**Por quê:** um pacote de figurinhas baixado da internet diria a um servidor que este celular tem o {=Erevos}, então as
figurinhas são embutidas e só os nomes delas viajam. As suas próprias são listadas num único valor selado do mesmo
tamanho para cada espaço e posição oculta, em uso ou não, para que uma lista em uso pareça igual a uma que não está:
100 é o que ela comporta. Um lugar só é enviado do Android: num computador ou no app web, o navegador perguntaria a um
serviço externo onde ele está.

### Prévias de links

Um link numa mensagem fica sublinhado, e só abre depois que você toca nele e confirma. Com **Prévias de links**
ativado, nos detalhes de uma conversa, um link que você envia vai com a prévia dele: no momento em que você o envia,
este celular busca a página e pega o título dela, uma linha sobre ela e uma imagem pequena, e eles vão dentro da
mensagem, criptografados de ponta a ponta. O celular que a recebe não busca nada: mostra o que chegou. Fica desativado
a menos que você o ative, e então fica ativado para todas as conversas do espaço; cada posição de conversas ocultas
tem um interruptor próprio, nos detalhes de uma conversa ali.

**Por quê:** só o celular de quem envia busca a página, então o celular que recebe um link não acessa nenhum site
escolhido por outra pessoa, e não mostra nada de si a esse site, nem mesmo o endereço dele.

- **O site vê o endereço de internet deste celular**, e quando, como veria de um navegador, mas não para quem é a
  mensagem. Com o **Pelo Tor** ligado, nas **Prévias de links**, a página e a imagem dela são buscadas só pelo Tor,
  seja qual for a definição de Tor do espaço, então o site não vê o endereço. Isso é mais lento e espera enquanto o
  Tor inicia; uma página que manda você para outro lugar, ou que não deixa o Tor entrar, fica sem prévia. Enquanto
  tudo no espaço passa pelo Tor (**Tudo** no Tor), as prévias só são feitas com o **Pelo Tor** ligado.
- O {=Erevos} num computador não faz nenhuma, mas mostra do mesmo jeito as que chegam.
- **Por LoRa**, que só leva pouca coisa, uma mensagem vai sem a prévia em vez de esperar, e não guarda nenhuma aqui.
- Uma prévia é o que a página diz de si mesma, verdade ou não. Um Erevos de antes disso mostra o link sem ela.

### Chamadas de voz e de vídeo

Na conversa de um contato, toque no fone verde no topo para uma chamada de voz, ou na câmera azul ao lado dele para
uma videochamada. Na primeira vez, o Android pergunta se o Erevos pode usar o microfone, e a câmera para o vídeo. O
celular da pessoa toca enquanto o {=Erevos} está aberto lá, em qualquer tela do espaço: ela toca em **Atender** ou
**Recusar**. Durante a chamada você pode silenciar, ligar ou desligar o alto-falante, desligar a sua câmera, alternar
entre a câmera frontal e a traseira, e **Encerrar**. Cada chamada deixa uma linha na conversa, como quanto tempo
durou, ou uma chamada perdida.

- **Atender com vídeo ou só com voz:** uma chamada que toca oferece **Atender**, só com voz, e **Atender com vídeo**,
  nas chamadas do Erevos{+ e nas do XMPP e do Matrix}; numa chamada de grupo são **Entrar** e **Entrar com vídeo**. Uma
  chamada de vídeo atendida só com voz começa com a sua câmera desligada.
- **Para onde vai o som** (Android): com fones Bluetooth ou com fio conectados, **Alto-falante** passa a ser **Saída de
  áudio**: mostra para onde vai o som agora, **Telefone**, **Alto-falante**, **Fones de ouvido** ou **Bluetooth**, e um
  toque lista todos, uns fones Bluetooth pelo próprio nome, para escolher. Fones conectados ao começar a chamada, ou
  durante ela, ficam com o som, como numa chamada telefônica, e ligar a câmera o deixa ali; quando se desconectam, o som
  volta ao telefone, ou ao alto-falante numa videochamada.
- **Ligar a câmera depois:** **Ligar câmera**, na tela da chamada, funciona quando o app do outro lado pode mudar uma
  chamada enquanto ela dura; uma chamada de grupo fica como você entrou.
- **Chamadas pós-quânticas:** entre dois {=Erevos} novos o bastante, o som e a imagem de uma chamada são criptografados também uma segunda vez, quadro a quadro, com uma chave combinada na conversa de vocês, que é pós-quântica: quem gravar a chamada hoje não vai conseguir abri-la depois, nem com um computador quântico. A tela da chamada diz **Criptografada de ponta a ponta, pós-quântica**; com um {=Erevos} mais antigo do outro lado, diz **não pós-quântica**, e a chamada segue como antes. Uma chamada num grupo pós-quântico (até 30 membros) também é pós-quântica; em qualquer outro grupo a tela diz **não pós-quântica**. A imagem vai então como VP8.
- **Tela gravada:** no Android 15 ou mais novo, enquanto a tela de uma chamada é gravada, o Erevos avisa o outro lado, e a chamada mostra isso em vermelho nas duas telas, também em grupo. Só um {=Erevos} tão novo quanto este fica sabendo. Um Android mais antigo, um computador, um navegador ou uma câmera apontada para a tela não dizem nada: não haver aviso não quer dizer que nada esteja gravando.
- **Adicionar vídeo a uma chamada de voz:** numa chamada de voz do Erevos, **Adicionar vídeo** liga a sua câmera quando
  a outra pessoa diz sim; se ela diz não, a chamada continua de voz.
- **Sua própria imagem:** numa videochamada sua câmera ocupa a tela até chegar a imagem do outro; depois vai para uma
  janela pequena no canto de cima, nos dois celulares, para cada um ver o outro e a si mesmo.
  Arraste-a com o dedo para onde quiser, acima dos botões: ela fica ali até a chamada terminar.
- **A nitidez da imagem:** mais nítida enquanto a chamada vai direto de celular para celular, no Wi-Fi e nos dados
  móveis, onde pode gastar até cerca de 2 GB por hora, entre enviados e recebidos. Por um servidor de chamadas, gasta
  até cerca de 1 GB. Numa rede fraca ela fica menos nítida sozinha, para não parar.
- **Qualidade:** o botão com esse nome na chamada. **Automático** vai até 720p. **Menos dados** deixa as duas imagens
  pequenas (360p), se o {=Erevos} deles também tiver isso. **1080p** aumenta a imagem que você envia, só enquanto a chamada
  vai direto; só para o que você envia pode gastar cerca de 2 GB por hora, e esquenta o celular. Na próxima chamada volta a Automático.
- **Gravar uma chamada:** na chamada, **Gravar chamada** pergunta primeiro ao outro lado. Nada é gravado antes do sim, e
  enquanto dura as duas telas o dizem. Qualquer um de vocês pode parar, e a gravação para com a chamada. Só o som é gravado,
  nunca a imagem; enquanto um microfone está mudo, dali nada é gravado. A gravação fica na conversa, onde você a ouve como
  uma mensagem de voz; com mais de meia hora, vem em partes. Ela é criptografada, vai para os backups de quem gravou, não para os dispositivos vinculados, e some com
  as mensagens temporárias da conversa. Os dois lados precisam de um {=Erevos} tão novo quanto este, e de uma chamada
  **pós-quântica**. Não em chamadas em grupo{+, nem em chamadas das outras redes}. Ninguém pode impedir o outro lado de
  gravar com outro aparelho, e em muitos países gravar sem o sim da outra pessoa é crime.
- **Mostrar a sua tela:** em uma chamada, **Mostrar tela** deixa o outro lado ver ao vivo o que está no seu celular
  (Android), também fora do Erevos, por exemplo para ajudar com uma configuração. Só vê, não pode tocar em nada, a não
  ser que você prepare **Ajuda de alguém de confiança**, mais abaixo. O próprio Erevos nunca aparece: no lugar dele
  fica preto. Todo o resto aparece: fotos, outros apps, as notificações deles e o que você digita. Termina com **Parar
  de mostrar**, com **Parar** na notificação, quando a tela apaga ou é bloqueada, e com a chamada. Enquanto isso, a
  sua câmera fica desligada. Em um computador, você escolhe uma tela ou uma janela, e o Erevos cobre as suas conversas
  enquanto você mostra. Um iPhone, o navegador de um celular e o Sailfish OS só podem ver. Os dois lados precisam de
  um {=Erevos} tão novo quanto este. Não em chamadas de grupo{+, nem em chamadas XMPP e Matrix}. Nenhum banco e nenhum
  serviço pede para ver a sua tela: se pedirem, encerre a chamada.
- **Apontar na tela do outro lado:** enquanto um celular Android mostra a tela a você, toque na imagem e ali aparece
  por um momento uma seta com o seu nome. Ela não aperta nada. Precisa de uma permissão naquele celular, **Sobrepor a
  outros apps**, que o {=Erevos} pede antes de mostrar a tela; se o Android não deixar ativá-la, abra lá primeiro as
  **Informações do app** do {=Erevos}, toque em ⋮ e em **Permitir configurações restritas**. **Mais perto** aumenta a
  imagem, e o dedo a move.
- **Deixar alguém tocar por você:** no Android, alguém de confiança também pode tocar no celular que você mostra, por
  exemplo para aumentar as letras. É preciso um segundo aplicativo, pequeno, o **Erevos Help**, e a permissão de
  acessibilidade dele: prepare-o uma vez, quando não estiver falando com ninguém no telefone, em **Configurações →
  Privacidade e segurança → Ajuda de alguém de confiança**, e escolha ali quem pode pedir.
  [Baixar o Erevos Help](https://github.com/azzinder/erevos-releases/releases/latest/download/erevos-help-android.apk): o arquivo vem na hora, sem página da web, e o Android pergunta se deve instalá-lo. Não o pegue de
  nenhum outro lugar.
  Só podem ser escolhidos
  contatos que você verificou pessoalmente, e ninguém vem ativado. Em uma chamada em que você mostra a sua tela, o
  outro lado toca em **Pedir para tocar**, e você diz sim nessa chamada, por 5, 10 ou 15 minutos. Durante todo esse
  tempo aparecem por cima de tudo uma moldura vermelha e o botão **Parar**, e quando você mesmo toca na tela, o outro
  lado espera. Nunca pode abrir o Erevos, instalar um aplicativo, mudar permissões ou o bloqueio, nem tocar onde o
  celular reconhece um banco ou uma senha. O Erevos Help conhece os bancos pelo nome e pelas telas que não se deixam
  capturar, então algum pode escapar: mantenha o seu banco fechado. O que foi aberto fica anotado no Erevos Help por
  30 dias, só no seu celular, nunca quem ajudou. Não onde a Proteção Avançada do Android estiver ativada.
- **Trocar de câmera:** **Virar** passa para a câmera seguinte. Num computador só aparece quando há mais de uma câmera.
- **Conversa sobre o vídeo:** numa videochamada com um contato, **Conversa** coloca a conversa sobre a imagem dele,
  transparente: arraste pelo topo, aumente ou diminua pelo canto e escreva como na conversa. ✕ ou **Conversa** de novo
  a esconde. Não em chamadas de grupo.
- **Como a chamada se conecta:** segure a tela da chamada por um momento para ver quanto do som do outro se perdeu ou
  precisou ser preenchido, o que se ouve como falhas, quantas vezes isso aconteceu, o tempo de ida e volta, o caminho da
  chamada e quanto demorou para tocar e para conectar. Um toque fecha. É medido só no seu celular e ajuda a descobrir por
  que uma chamada soa mal.

**Uma chamada para um telefone que demora a recebê-la:** quando o telefone deles recebe a sua chamada tarde, por
exemplo porque lê pelo Tor, **Chamando…** aparece por até um minuto e um quarto, e assim que toca lá, toca por 45
segundos a partir daí, para que uma chamada que chegou tarde não toque no telefone deles só para parar logo em
seguida. O telefone deles também lê uma chamada antes de tudo o que tem para enviar, e após uma troca de rede (do
Wi-Fi para dados móveis) volta a esperar chamadas logo em seguida.

**Uma chamada comum pela rede móvel:** quando um contato tem o número de telefone vinculado a ele, ou está vinculado a
um dos seus contatos com número (**Vincular a um dos meus contatos** na conversa dele, primeiro um número de celular),
o teclado laranja no topo da conversa dele, antes da câmera, abre um teclado com esse número digitado{~, e o do topo de
uma conversa de SMS também}. É {~o **Telefone** do Erevos quando o Erevos é o app de telefone, ou senão |}o do próprio
celular: toque na tecla de chamada ali. Uma chamada assim passa pela rede da operadora e não é criptografada{~, como um
SMS comum não é}. As conversas ocultas e os computadores não têm isso.

- **Criptografada de ponta a ponta:** a chamada é estabelecida com mensagens pelo servidor, ou pelo Nostr quando não há
  servidor entre vocês, criptografadas como o resto. Elas levam a chave que criptografa a própria chamada, então ninguém
  no meio pode ouvir, nem mesmo o servidor de chamadas abaixo.
- **Pelo servidor de chamadas:** um servidor montado com o kit em \`deploy/relay\` tem um servidor de chamadas ao lado.
  Com **ANONYMOUS**, a chamada passa por ele, então o celular do seu contato não fica sabendo o seu endereço IP. Com
  **SPEED**, a chamada vai direto de celular para celular onde pode, o jeito mais rápido, e pelo servidor de chamadas
  onde não pode; o celular do seu contato vê o seu endereço nos dois casos. Por Wi-Fi ou dados móveis, em qualquer
  lugar.
- **Sem servidor de chamadas** (um servidor no seu próprio computador, por exemplo, ou nenhum servidor): com **SPEED**,
  a chamada vai direto de celular para celular pela internet, sem perguntar antes. Cada celular vê então o endereço de
  internet do outro, e um servidor auxiliar diz a cada um o seu. Algumas redes, sobretudo as móveis, não deixam nada
  entrar de fora: a tela da chamada diz então **A chamada não conectou direto**, e outra rede, como um Wi-Fi, muitas
  vezes ajuda. Com **ANONYMOUS**, o Erevos pergunta antes, e a chamada só funciona na mesma rede Wi-Fi. Com
  **INVISIBLE** não há chamadas. Veja [Quão visível você é?](#direct).
- **Sem internet:** na mesma rede Wi-Fi, no hotspot de um celular, ou na rede Wi-Fi que dois celulares criam (Wi-Fi
  Direct), com um espaço aberto nos dois, uma chamada não precisa de servidor nenhum: ela é estabelecida pela conexão por
  perto e vai direto entre os celulares (ou computadores). O mesmo vale para mensagens de grupo e chamadas de grupo.
- **Em segundo plano (Android):** enquanto um espaço está aberto, o Erevos continua rodando quando você sai dele, com
  o botão de início, com Voltar na primeira tela dele ou deslizando-o para fora dos apps recentes, com um aviso
  discreto, "Erevos – Ready for calls and messages", que não aparece na tela de bloqueio. Ele espera no servidor e nas
  conexões com celulares por perto, para que as mensagens cheguem: um aviso diz só "New message", ou quantas chegaram, e
  num celular bloqueado só "Erevos". Uma solicitação de mensagem, de alguém que só tem o seu link de contato, gera o
  mesmo aviso e som, e conta no ícone, como qualquer mensagem. Uma chamada toca com o toque do celular e um aviso,
  "Incoming call" (ou "Incoming video call") – "Open Erevos to answer", sem nome, também sobre a tela de bloqueio e o
  protetor de tela, e a tela acorda. Toque nele para atender. Com o bloqueio com senha ativado, uma chamada que toca
  aparece antes da senha, e o Erevos bloqueia assim que ela termina. Bloqueado, o espaço continua atrás da tela da
  senha, então mensagens e chamadas ainda chegam, e uma chamada aparece sobre a tela da senha. Só as conversas e os
  grupos desse espaço chegam assim, e as conversas ocultas com **Receber quando fechadas** ativado; as outras conversas
  ocultas só dizem que chegou uma mensagem, ou tocam sem nome, se você permitir (veja Conversas ocultas). Defina isso em
  **Configurações** → **Notificações** → **Em segundo plano**: **Receber e tocar** (o padrão) ou **Só com o Erevos na
  tela**, e **Avisar quando chega mensagem** (o padrão) ou **Sem aviso**, que vale também para quando o Erevos está na
  tela. Ali também, se o Android pedir, **Continuar rodando com economia de bateria** e **Mostrar chamadas sobre a tela
  de bloqueio**. Abaixo, **Só o desperdício** (o padrão), **E os celulares por perto** e **E o sono** definem quanta
  bateria ele poupa em segundo plano: a segunda desliga também os rádios para celulares por perto enquanto o Erevos está
  em segundo plano, a terceira deixa também o celular dormir, de modo que o Erevos olha o servidor cerca de uma vez por
  minuto e uma mensagem ou uma chamada pode chegar um ou dois minutos atrasada.
- **E o sono leve:** uma quarta opção ali, entre **E os celulares por perto** e **E o sono**. O celular pode dormir, mas o Erevos deixa aberta a sua espera no servidor, de modo que o que chega acorda o celular e uma mensagem ou uma chamada continua a chegar de imediato onde a rede e o Android o permitem; o Erevos também olha por si mesmo a cada poucos minutos. É nova e ainda não foi experimentada em muitos celulares: se com ela as mensagens chegarem tarde, escolhe outra.
- **Quando o Android o fecha:** o Android ainda pode fechar o Erevos em segundo plano, por exemplo quando o celular está
  com pouca memória. O Erevos guarda suas chaves só enquanto um espaço está aberto, então não consegue reiniciar
  sozinho: um pequeno vigia próprio, que o Android deixa rodando muito depois de fechar o app, pergunta então ao servidor do espaço aberto se chegaram mensagens, e diz só «Nova mensagem», quantas, ou «Chamada recebida», nunca quem; as mensagens em si chegam quando você abre o Erevos. Se o celular fechar também o vigia, ele reinicia sozinho. Ele não espera nada enquanto a VPN do próprio app está ligada, para um espaço ou conversa que passa pelo Tor, para as conversas ocultas, nem com o aviso de mensagens desligado. Sem ele, uma notificação discreta diz «Fechado pelo Android», com o motivo dado pelo Android em poucas palavras, e nada chega até você abri-lo. No Android 11 e posteriores, o mesmo lugar em **Configurações** → **Notificações** → **Em
  segundo plano** também diz quando aconteceu pela última vez e por quê, como o Android guardou, por um mês. Nada disso
  sai do celular. Se o celular estava com pouca memória, fechar outros apps ajuda; se o Erevos travou, conte para nós
  quando.
- **Notificações com o app fechado (Android):** para um celular que fecha o Erevos mesmo assim, ou um espaço que
  você deixa bloqueado. Com um app de UnifiedPush instalado (como o ntfy, que traz os push do próprio servidor),
  **Configurações** → **Notificações** → **Notificações com o app fechado** → **Ativar** pede a ele um endereço push para o
  espaço, e seu servidor envia um push para lá quando chega algo. Enquanto nenhum espaço estiver aberto, o Erevos mostra
  então “Nova mensagem” ou quantas chegaram, ou “Chamada recebida” com “Abra o Erevos para atender”, ou “Chamada
  perdida”: nunca quem, nem em qual espaço. O push não leva mensagem nem remetente, e o que ele diz é criptografado para
  este celular, mas o servidor do app de UnifiedPush vê quando chega algo. Enquanto um espaço está aberto, o Erevos
  espera no servidor por conta própria, como sem elas. Cada espaço tem seu próprio endereço, e o app de UnifiedPush
  mostra o Erevos o mesmo número de vezes, quantos espaços as ativarem. Seu servidor precisa ser novo o bastante para
  aceitar esses endereços. O botão de pânico remove todos.
  Quem vê o Erevos nessa lista pode saber que algum espaço daqui as ativou, mesmo um que você não mostra.
  Um espaço em outro servidor se registra com a chave desse servidor, que o app UnifiedPush vê: deixe-as desativadas em
  um espaço que você não mostra. No ANONYMOUS e no INVISIBLE, o app UnifiedPush se conecta sozinho ao servidor dele, fora
  do Tor, então esse servidor vê o endereço de internet do celular: o Erevos avisa antes de ativá-las.
  **Trocar o app**, ali quando há dois ou mais apps UnifiedPush no celular (como ntfy e NextPush), deixa você escolher
  outro sem desinstalar nenhum: o que estava registrado no antigo some, este espaço se registra logo no novo, e outro
  espaço que as tenha ativadas passa para ele quando abrir de novo.
- **O número no ícone:** com **Avisar quando chega mensagem** ligado, quando você sai do Erevos com mensagens não
  lidas nas conversas e grupos do espaço aberto, a notificação fica, sem som, e diz quantas são, com as que avisar
  depois; ela some enquanto o Erevos está na tela, e volta quando você sai dele, até você lê-las. Não conta as
  mensagens de uma conversa em silêncio (veja Notificações desta conversa), nem as de uma oculta quando você sai. O
  launcher do Android a mostra no ícone do Erevos, como um número ou, em alguns telefones, como os Pixel, como um
  ponto. **Configurações** → **Notificações** → **Número no ícone** o desliga: aí a notificação só fala do que chegou
  desde a última vez que você teve o Erevos aberto, e o número do launcher some com ela. Uma mensagem apagada para
  todos antes de você lê-la, ou lida num computador conectado, deixa de contar.

  **Por quê:** no Android só uma notificação consegue pôr um número no ícone de um app, então a notificação fica
  enquanto há mensagens esperando; ela não diz mais do que quantas são, como sempre disse.
- **Um espaço que está fechado:** ele não recebe nada, pois a chave dele só está na memória enquanto está aberto: as
  mensagens dele esperam no servidor dele e chegam quando você o abre. A menos que você escolha, nesse espaço, **Também
  enquanto outro espaço está aberto** em **Configurações** → **Notificações** → **Em segundo plano** (o padrão é **Este
  espaço só enquanto aberto**): então, enquanto outro espaço está aberto e recebe, ele diz só "New message", ou quantas
  chegaram, com o mesmo aviso desse espaço, nunca qual espaço, e as conversas ocultas dele não dizem nada. O que
  outros celulares levaram até o servidor dele conta como mensagem, as exclusões também, e uma mensagem enviada a ele sem
  som toca como sempre (veja **Enviar sem som**). Para isso o celular guarda os endereços das filas dele no servidor fora
  da senha dele, entre elas a fila em que cada contato dele escreve, até 64 contatos, nunca as chaves dele, quem são
  os contatos dele ou as mensagens dele, e pergunta ao servidor só quantas chegaram, nunca as próprias mensagens: elas
  ficam lá até o espaço abrir. Um espaço que passa pelo Tor (**Mensagens** ou **Tudo**, em **O que passa
  pelo Tor**) só é consultado pelo Tor: enquanto o espaço aberto está com o Tor desativado, ou o Tor dele está
  iniciando ou acabou de falhar, o espaço fechado não diz nada, e o que chegou é avisado assim que o Tor estiver
  pronto ali.

  **Por quê:** um espaço atrás de uma segunda senha não pode mostrar que está ali, então isso fica desativado a menos
  que você o ative, e então ele não diz mais do que o espaço aberto diria. Consultado direto do celular enquanto outro
  espaço está aberto, o servidor dele ou alguém que observe a rede poderia ligar os dois espaços pelo endereço de
  internet do celular. Como cada contato escreve numa fila própria, o espaço precisa perguntar também por cada uma
  delas, senão as mensagens deles não diriam nada. O custo é que o servidor dele pode perceber que os dois espaços estão
  num mesmo celular, e alguém que examine o celular com ferramentas pode descobrir que um segundo espaço guarda
  endereços ali, e quantos contatos ele tem.
- **Um ponto para os outros espaços:** num espaço com **Também enquanto outro espaço está aberto**, **Ponto nos outros
  espaços**, logo abaixo (o padrão é **Sem ponto**), mostra também um pequeno ponto no cadeado acima das conversas do
  espaço aberto, assim que chegou uma mensagem a este enquanto estava fechado, até você abri-lo: nunca quantas, nem
  qual espaço. Funciona onde o aviso funciona: no Android, enquanto o espaço aberto tem **Receber e tocar** e **Avisar
  quando chega mensagem** ligados. Para isso o celular guarda, ao lado dos endereços acima, só se chegou uma mensagem.
  Quem vê as conversas do espaço aberto vê também o ponto, e pode suspeitar que há outro espaço.
- **Quando o celular liga:** onde o Erevos recebe em segundo plano, ele inicia sozinho depois que o celular liga, ou
  depois que o Erevos é atualizado: **Iniciar quando o celular ligar**, em **Configurações** → **Notificações** → **Em
  segundo plano**, é o padrão, e **Esperar até eu abrir** ali o deixa fechado até você abri-lo. Ele inicia sem nenhum
  espaço aberto, pois um espaço com senha só abre com ela e o Erevos não guarda nenhuma chave no celular. Então, até
  você abrir um espaço, ele não lê nenhuma mensagem, não mostra nada do que chegou e não toca para nenhuma chamada. Só
  os espaços com **Também enquanto outro espaço está aberto** perguntam ao servidor deles se chegou algo, sem pegar: um
  aviso discreto diz "Bloqueado: só avisa que chegaram mensagens", e quando chega algo aparece "Nova mensagem", ou
  quantas chegaram, nunca qual espaço, nem quem ou o quê; uma chamada conta como algo que chegou, e não toca. Os
  espaços que passam pelo Tor não dizem nada até um espaço abrir. Sem nenhum espaço assim, ou com **Sem aviso**, só um
  aviso discreto diz "Bloqueado. Abra para voltar a receber chamadas e mensagens.", e um toque nele abre o Erevos. Um
  Erevos sem senha também não abre sozinho: ele também diz que está bloqueado até você abri-lo. Assim que um espaço
  está aberto, ele recebe e toca como sempre. Só no Android.

  **Por quê:** depois de um reinício o Erevos não podia avisar que há mensagens esperando até você por acaso abri-lo.
  Sem a sua senha ele continua sem poder lê-las, então não diz mais do que um espaço fechado diz.
- **Onde ele não consegue tocar:** parado pelo Android (ou pela economia de bateria do celular, ou pela configuração
  própria do fabricante do celular), depois de o celular reiniciar até você abrir o Erevos e o espaço uma vez, em outro
  espaço (ele só diz que chegou uma mensagem, se você permitir, como acima), ou num computador ou no app web enquanto
  fechado. Uma chamada ali aparece como chamada perdida quando o Erevos abrir. Quando o Android fecha o Erevos enquanto
  ele recebe e o inicia de novo, como costuma fazer, um aviso discreto diz isso: abra o Erevos e o espaço para receber
  de novo. Depois de **Forçar parada**, com o uso da bateria definido como Restrito, ou quando a configuração própria
  do fabricante do celular o fecha, o Android não inicia nada de novo, então nenhum aviso diz isso: o aviso "Erevos"
  simplesmente some, e nada toca até você abrir o Erevos. **Permissões** (abaixo) avisa antes se uma dessas coisas
  estiver definida. Também aparece um, "Locked", quando o espaço que recebia fecha (depois de restaurar um backup, por
  exemplo) e o Erevos sai da tela pedindo a senha. Uma solicitação de mensagem não pode ligar para você até você
  aceitá-la.
- **Permissões (Android):** **Configurações** → **Geral** → **Permissões** mostra o que o Android deixa o Erevos fazer
  para chamadas e mensagens em segundo plano (avisos, o aviso de chamada e que ele apareça na tela, o aviso de
  mensagens, com os avisos "Messages without sound" e "Messages with a chat's own sound" dele, que também mantêm o
  número no ícone, chamadas sobre a tela de bloqueio, rodar com economia de bateria, rodar em segundo plano sem o uso
  da bateria definido como Restrito, não ser pausado quando não usado, dados móveis em segundo plano, o microfone) e
  para outras coisas (o som de mensagens novas, avisos na tela de bloqueio, chamadas pelo Não perturbe, câmera,
  celulares por perto, contatos, horários exatos para {~SMS enviados depois e |}lembretes, o aviso de lembretes depois que
  chegou um lembrete), cada um com o motivo e um botão que abre a própria pergunta ou configuração do Android. Também
  diz quando o celular está no silencioso ou no vibrar, quando a economia de bateria está ativada, e quando o Não
  perturbe está ativado sem deixar passar as chamadas do Erevos. Em celulares Huawei, Honor, Xiaomi, OPPO, realme,
  OnePlus, vivo, Samsung e ASUS, também diz onde fica a configuração própria do fabricante, que o Erevos não consegue
  ler: toque em **Já fiz** quando estiver configurada. Depois de cada versão nova, e na primeira vez, abre sozinho
  quando chamadas ou mensagens precisam de algo.
  Na tela inicial, uma linha acima das conversas diz se o celular está pronto para receber mesmo com o Erevos fechado:
  quando falta algo de que chamadas e mensagens precisam, diz o quê, e **Corrigir** abre **Permissões**; com **Só com o
  Erevos na tela**, diz isso, e um toque abre essa configuração.
  No app web mostra o que o navegador permite, veja
  [Num iPhone](#iphone).
- **Uma chamada de cada vez.** Uma chamada continua enquanto você passa entre as telas do espaço. Ela termina quando o
  espaço fecha, e uma chamada nas conversas ocultas quando elas fecham, o que elas não fazem durante uma chamada.
  Deslizar o Erevos para fora dos apps recentes também encerra uma chamada.
- As chamadas não passam por um celular por perto nem por Bluetooth. Ali, **Talkie** em **+** transforma a conversa
  num walkie-talkie, e **Talkie ativado** aparece sobre o campo: segure o walkie-talkie no fim da barra enquanto fala,
  solte, e a sua voz toca no celular da pessoa conforme chega, se a conversa com você estiver aberta lá; senão, ela
  espera como mensagem de voz. É uma mensagem de voz menor (cerca de 3 KB por segundo), então vai para todo lugar
  aonde uma mensagem vai, Bluetooth incluído.

**Por quê:** as chaves que abrem as mensagens de um espaço só estão na memória enquanto ele está aberto, e seladas atrás
da senha dele nos outros momentos. Então, depois de o celular reiniciar, nada pode ser lido e nada toca até você abrir
o Erevos e o espaço uma vez; e as conversas ocultas, cuja chave só está na memória enquanto elas estão abertas, a
menos que **Receber quando fechadas** a guarde com o espaço, nos outros casos só dizem que chegou uma mensagem, ou
tocam sem nome, se você permitir.

> As configurações do servidor, a sua fila, os seus contatos e os nomes deles, as chaves das suas conversas e as
> mensagens ficam guardados neste espaço, selados. O histórico não tem limite: ele é guardado em páginas seladas do
> mesmo tamanho, misturadas com as páginas dos outros espaços e das conversas ocultas, então só aparece quanto todos
> ocupam juntos, não de quem são. O resto é guardado com o mesmo tamanho para cada espaço e para as conversas ocultas,
> em uso ou não; o que é maior vai para páginas como as do histórico, no meio delas. As mensagens apagadas podem ficar
> um tempo no armazenamento do celular, seladas como o resto, até que algo seja gravado por cima delas. As mensagens
> enviadas ou recebidas por perto são guardadas do mesmo jeito.

**Por um fone, um relógio ou o carro** (Android): ative em **Configurações** → **Chamadas**, e o botão deles atende, encerra e
silencia uma chamada do Erevos. O celular então sabe que há uma chamada do Erevos, nunca com quem. Desativado no começo, e nunca para conversas ocultas.

**Em uma janela pequena** (Android): saia do Erevos durante uma chamada de vídeo, e a imagem continua em um canto. Nunca para conversas
ocultas. **Desfocar ao meu redor** (Android), em uma chamada de vídeo, desfoca o que está atrás de você no próprio celular, antes que a imagem
saia dele. Em uma chamada em grupo, **Levantar a mão** diz aos outros que você quer falar. A tela da chamada diz por onde ela vai: direto
entre os celulares, ou por um servidor de chamadas, que não consegue ouvi-la.

### Por que o Erevos pede permissões (Android) {#permissions}

**Configurações** → **Geral** → **Permissões** lista cada coisa que o Android deixa o Erevos fazer, com para que serve
e um botão que abre a pergunta ou a configuração do próprio Android. O que as chamadas e as mensagens precisam vem
primeiro; o resto você pode deixar até usar aquilo para que serve.

**Por quê:** o Erevos espera ele mesmo no servidor dele, sem nenhum serviço de push do Google ou do fabricante do
celular no meio para avisar que algo chegou, então ninguém mais fica sabendo quando escrevem para você. O Android só
deixa um app fazer isso com a tela apagada quando ele pode rodar em segundo plano, na bateria, e mostrar suas
notificações; e uma chamada precisa do microfone e de aparecer sobre a tela de bloqueio. Sem elas, chamadas e
mensagens chegam só enquanto o Erevos está à vista.

## Conversas em grupo {#groups}

No menu da tela inicial, **Novo grupo**: dê um nome a ele, marque os contatos a convidar e toque em **Criar o grupo**.
Você é o admin dele. O celular de cada contato responde sozinho na próxima vez que o {=Erevos} estiver aberto lá, e entra:
o grupo então aparece na tela inicial da pessoa, com uma nota de quem a adicionou. Um celular só entra num grupo cujo
admin é o contato que o convidou, e um admin só deixa entrar um contato como ele mesmo, nunca como outra pessoa. Os
grupos passam pelo servidor, então ele precisa estar definido.

**Por quê:** só o celular do admin muda o grupo (quem está nele, o nome), então nenhum servidor precisa ordenar as
mudanças: todo celular as recebe desse único celular. Por isso um membro sai pedindo ao admin, e só o admin adiciona
ou remove membros.

- **Quem pode ser convidado:** contatos que você aceitou, neste espaço. Membros que não são contatos uns dos outros
  ainda conversam no grupo, e aparecem pelo começo da chave deles.
- **Adicionar como contato:** na lista de membros (**⋯**), **Adicionar como contato** abaixo de um membro que não é
  seu contato pede a ele, numa mensagem que só ele recebe, o link de contato dele, e dá a ele o seu. No celular dele o
  pedido aparece uma vez, no topo do grupo, e ele toca em **Enviar** ou **Não enviar**; se ele tocar em **Não
  enviar**, você não fica sabendo. Assim que ele envia, vocês viram contatos um do outro, com uma conversa própria, e
  **Nome** dá um nome a ele, como faz abaixo de qualquer contato que ainda não tem nome. Nenhuma resposta pode
  significar que ele ainda não abriu o grupo, disse não, tem um {=Erevos} mais antigo, ou ainda tem você como contato, o
  que não mostra nada a ele; depois de uma semana você pode pedir de novo. Assim que vocês viram contatos um do outro,
  em qualquer grupo ou por um link de contato, o que foi pedido nos seus outros grupos some, e o pedido dele deixa de
  aparecer. Um membro removido do grupo não pede mais nada. Se dois membros mostram a mesma chave, um deles não é quem
  diz ser, e nenhum link de contato vai para nenhum deles nem é aceito de nenhum deles. Não nos grupos públicos. Pedir
  é para o celular que tem a conta; **Nome** também funciona num dispositivo conectado. **Não precisa**, ao lado de **Adicionar como contato**, deixa de sugerir esse membro nesse grupo, só neste telefone; **Sugerir de novo**, abaixo, desfaz isso.
- **Criptografada de ponta a ponta para o grupo:** MLS (RFC 9420). Cada mensagem é criptografada uma vez para o
  grupo, e depois selada de novo para cada membro, então o que chega à fila de cada membro não se parece com nada que
  os outros recebem, e nenhum servidor consegue saber quem está num grupo. Ela vai direto para a fila de cada membro, pelo
  seu servidor. Toda semana as chaves de cada celular no grupo são renovadas, as do admin por ele mesmo e as de cada
  membro pelo admin, para que chaves tiradas de um celular uma vez parem de ler o grupo.
- **Membros:** toque no nome do grupo no topo, ou em **⋯** ao lado dele. O admin adiciona contatos, remove membros e
  renomeia o grupo. Um membro removido não lê mais nada do que o grupo diz a partir daí, e o grupo fica no celular
  dele, só para leitura, até ele apagá-lo.
- **Tópicos:** toque e segure uma mensagem e escolha **Responder no tópico** para responder a ela num tópico, ou toque
  em **n respostas no tópico** abaixo de uma mensagem para abri-lo. O tópico aparece sozinho, e o que você envia ali
  responde a ela.
- **Descrição:** o admin do grupo a escreve na folha de membros, em **Descrição**, e toca em **Salvar**. Todo membro a
  lê, também quem entrar depois. Uma mudança feita por qualquer outra pessoa é ignorada.
- **Sair:** **Sair do grupo** pede ao admin, cujo celular remove você na próxima vez que o {=Erevos} estiver aberto lá. O
  botão do próprio admin é **Fechar o grupo**: ele remove todos os membros.
- **Um só admin:** um grupo privado tem um admin, quem o criou. **Por quê:** as mudanças do grupo precisam chegar numa
  só ordem, e com o MLS nenhum servidor as põe em ordem, então dois admins poderiam mudar o grupo ao mesmo tempo e
  parti-lo em dois. Um Erevos de antes disso aceita mudanças só de quem criou o grupo.
- **Os membros num relance:** um membro que é seu contato, e compartilha quando esteve aberto pela última vez, mostra
  um ponto cheio e **On-line**, ou um vazio e quando esteve lá pela última vez.
- **Quem envia fotos e vídeos:** o admin escolhe **Todos os membros** ou **Só o administrador** na lista de membros.
  Celulares com um {=Erevos} de antes não seguem isso: fotos e vídeos que eles enviam mesmo assim não aparecem para os
  outros. **Quem adiciona membros** é sempre o admin, pelo motivo em **Um só admin**.
- **Notificações:** **Tudo**, **Só quando me mencionam** (uma mensagem que menciona você com @) ou **Silenciar** (nada,
  nem isso). As chamadas continuam tocando. Só neste celular.
- **Chamadas de grupo:** o fone verde no topo do grupo inicia uma chamada de voz nele, e a câmera azul ao lado dele
  uma videochamada (também **Videochamada** em **⋯**). Enquanto uma está em andamento, só o botão dela aparece, para
  entrar nela. Ela toca nos celulares dos membros onde o {=Erevos} está aberto, e quem atende está nela. Uma chamada em
  andamento aparece no topo do grupo, para entrar mais tarde. Até oito pessoas: cada celular se conecta a cada um dos
  outros, pelo servidor de chamadas, para que nenhum celular veja o endereço IP de outro; sem servidor de chamadas, só na
  mesma rede Wi-Fi. Criptografada de ponta a ponta entre cada dois celulares, com as chaves enviadas na criptografia
  do grupo. Numa videochamada cada celular envia a sua imagem a cada um dos outros, então as imagens aparecem para até
  quatro pessoas; com mais, elas pausam e o som continua, até que um servidor para videochamadas maiores seja montado.
  Uma chamada que toca oferece **Entrar** e **Entrar com vídeo**.
- **Fotos, arquivos e mensagens de voz:** **+** ao lado do campo envia uma foto ou um arquivo, como na conversa de um
  contato, com a mesma **Qualidade da foto**; segure o microfone enquanto fala, e solte para enviar. Cada um é
  criptografado com uma chave própria e posto no seu servidor uma vez, e só o lugar onde está e a chave dele vão para o
  grupo, na criptografia dele. O celular de cada membro o pega de lá pelo próprio servidor: até 32 MB sozinho enquanto o
  grupo está aberto, um maior quando tocado. Toque numa foto para vê-la inteira, num arquivo para salvá-lo, numa
  mensagem de voz para ouvi-la.
  - **O servidor o guarda por 14 dias,** criptografado, pois não tem como saber quando todos os membros o pegaram.
  - **Só pelo servidor,** mesmo quando os membros estão perto.
  - **Um membro que entra depois** não recebe o que veio antes, como acontece com as palavras. Um membro cujo {=Erevos} é
    de antes desta versão não vê nada disso.
  - **No celular**, cada um fica nos seus pedaços, selado, como na conversa de um contato. Apagar o grupo aqui os
    apaga.
- **O menu de uma mensagem,** ao segurá-la, como na conversa de um contato: as reações, **Responder**, **Encaminhar**,
  **Favoritar**, **Fixar**, **Copiar**, **Editar** e **Apagar**. Cada membro tem uma reação numa mensagem, e uma
  enquete mostra quem escolheu o quê. Uma mensagem fixada é para todos, e qualquer membro pode **Desafixar**.
  **Editar** troca as suas próprias palavras por novas para todos os membros, até um dia depois de enviadas, marcadas
  **Editada**. **Apagar** pergunta **Este celular** ou, para uma mensagem sua, **Para todos**: o {=Erevos} dos membros
  também a apaga, e uma foto, arquivo ou mensagem de voz sua sai do seu servidor na hora em vez de em 14 dias. **+** tem
  **Figurinha**, **Localização** e **Enquete** aqui também. Os links ficam sublinhados e pedem confirmação antes de
  abrir, e as **Prévias de links**, quando ativadas, vão com os seus. Na lista de membros, ou na própria tela de um
  grupo público, **Buscar nesta conversa** percorre as mensagens do grupo e **Exportar conversa** as grava num
  arquivo, e **Mídia, links e arquivos** lista as fotos, vídeos, mensagens de voz, músicas, arquivos e links do grupo, cada tipo à parte, como na conversa de um contato (veja acima), cada um indo até a sua mensagem; **Mensagens favoritas** e a busca da tela inicial também incluem os grupos. Um membro cujo {=Erevos} é de
  antes desta versão vê as palavras, o emoji de uma figurinha, as coordenadas de um lugar e a pergunta de uma enquete,
  e nada das reações, mensagens fixadas, edições e exclusões. **Selecionar** escolhe várias mensagens para copiar,
  encaminhar ou apagar juntas, uma enquete sua tem **Encerrar enquete**, e o **+** tem também **Cartão de contato**.
  **Para todos** só é oferecido ao apagar se tudo o que você escolheu for seu.
- **Citar um membro:** digite **@** no campo da mensagem e os membros cujos nomes começam com o que vem depois
  aparecem acima: toque em um para pôr o nome inteiro. Um membro citado assim é avisado da mensagem mesmo que tenha
  silenciado o grupo. Só valem nomes inteiros, então **@Ana** não cita Ana Maria. Um Erevos de antes mostra só as
  palavras e avisa como dizem as configurações do grupo.
- **Ainda não:** mensagens temporárias nos grupos, e grupos por um celular por perto.

## Grupos públicos {#public-groups}

Um grupo público é um em que qualquer pessoa com o link dele, ou o código QR dele, pode pedir para entrar: para um
clube, uma rua ou uma turma, onde nem todos são seus contatos. No menu da tela inicial, **Grupos públicos**: dê um nome
a ele e o nome com que você aparece nele, escolha quem entra e toque em **Criar o grupo público**. Você é o dono dele.
As mensagens dele são criptografadas de ponta a ponta com MLS e vão para cada membro como em qualquer grupo, e nenhum
servidor fica sabendo quem está nele.

- **O link:** toque no nome do grupo no topo para ver o link e o código QR dele, e em **Compartilhar o link**. Quem o
  abre, ou lê o código com a câmera do celular, escolhe o nome que o grupo vê e toca em **Pedir para entrar**. Um link
  também pode ser colado em **Entrar por um link**. Todo membro tem o link, e pode passá-lo adiante.
- **Descrição:** o dono ou um admin a escreve na tela própria do grupo, em **Descrição**, e toca em **Salvar**; todos no
  grupo a leem.
- **Entradas enquanto você está fora:** o pedido espera no seu servidor, selado para que só o seu celular o abra, até o
  Erevos estar aberto no seu celular: ele olha a cada poucos segundos enquanto o Erevos está na tela, e mais ou menos a
  cada minuto em segundo plano. Então ele deixa a pessoa entrar, e o grupo aparece no celular dela.
- **Quem entra:** **Qualquer pessoa com o link**, ou **Um admin aprova a entrada**: então quem pede espera em
  **Pedidos para entrar**, até você ou um admin tocar em **Aceitar** ou **Recusar**. O seu celular ainda deixa a
  pessoa entrar, assim que fica sabendo.
- **Admins:** em **Membros**, toque em **Moderar** ao lado de um membro, depois em **Tornar admin**. Os admins
  silenciam, removem e banem membros, deixam entrar quem pede e apagam uma mensagem para todos; só você modera os
  admins, e ninguém modera você.
  - **Silenciar:** o celular da pessoa não envia nada no grupo, e nenhum celular mostra o que o dela envia mesmo
    assim. **Deixar escrever** desfaz isso.
  - **Remover:** ela não lê mais nada do que o grupo diz a partir daí, e pode pedir para entrar de novo pelo link.
  - **Banir:** removida, e o que o celular dela pedir depois é recusado. **Retirar o banimento**, em **Banidos**,
    desfaz isso. Um banimento barra o mesmo celular, não alguém que volta com uma nova fila no servidor: contra isso,
    escolha **Um admin aprova a entrada**, ou troque o link.
  - **Apagar para todos:** as últimas mensagens ficam listadas embaixo; **Apagar** tira uma do celular de todos os
    membros. Quem já a leu pode ter guardado uma cópia.
- **Trocar o link:** o link e o código QR compartilhados até então param de funcionar na hora, e todo membro recebe o
  novo. Os pedidos ainda aguardando no antigo se perdem.
- **Transferir o grupo:** em **Moderar** de um membro. O celular dele passa a ser o dono a partir daí e deixa as
  pessoas entrarem, então o link muda para um no servidor dele; você continua admin. Se o seu celular se perder antes de
  você transferi-lo, ninguém mais pode deixar ninguém entrar, embora o grupo continue para quem está nele.
- **Fechar o grupo** remove todos os membros. O **Sair do grupo** de um membro pede ao seu celular que o remova.
- **Um grupo descartável,** para uma ocasião: antes de criá-lo, em **Termina**, escolha **Depois de um dia**, **Depois
  de 3 dias** ou **Depois de 7 dias**. Quando o tempo acaba, o {=Erevos} de cada membro o apaga, cada um pelo relógio do
  próprio celular, com as mensagens, fotos e arquivos, da próxima vez que estiver aberto, e o link deixa de funcionar.
  Quando ele termina é definido ao criar o grupo e nunca muda. A tela do próprio grupo diz quando ele termina. Um
  membro com um {=Erevos} mais antigo o mantém, e até lá qualquer um pode ter guardado uma cópia ou uma captura de tela.
- **Até 30 membros, ou 100 se você deixar crescer.** Um grupo criado agora é pós-quântico e comporta 30. Quem pede para
  entrar num grupo cheio espera, e a tela do grupo pergunta a você o que fazer: **Deixar crescer** o leva até 100 membros,
  e o que for escrito a partir daí não é pós-quântico; **Continuar pós-quântico** o mantém em 30, e quem espera não
  entra. Para crescer, ele precisa de uma resposta do celular de cada membro: até lá a tela diz **O grupo está prestes a
  crescer** e quem falta, e você ainda pode mudar de ideia. Um grupo público criado antes comporta 100.
- **Todo celular num grupo público precisa desta versão do {=Erevos}.** Os grupos feitos com contatos funcionam como
  antes.

**Por quê:** só o celular do dono muda o grupo e deixa as pessoas entrarem, então as mudanças nunca competem e nenhum
servidor precisa ordená-las. É por isso que o grupo continua sem ele, mas ninguém novo entra: transfira-o antes de
trocar de celular.

### O que um grupo público revela

> Qualquer pessoa com o link pode ler o grupo a partir do momento em que entra, nunca o que foi dito antes, e o link
> pode ser passado adiante: troque-o para impedir isso.

- **O link** mostra o nome do grupo e o endereço do seu servidor a quem o vê.
- **Todo membro vê de todos os membros** o nome escolhido, uma chave feita só para este grupo, o endereço do servidor e o
  sender id da fila deles. A chave não diz nada de quem eles são nas conversas deles, nem de que outros grupos
  participam. A fila é uma em que só os grupos públicos deles leem, não a do link de contato deles, a mesma em cada um
  dos grupos públicos deles (um {=Erevos} anterior ao 2.0.0 informa a do link de contato).
- **Os nomes são escolhidos, não comprovados:** qualquer pessoa pode se chamar de qualquer coisa. O começo da chave de
  cada membro aparece ao lado do nome, e o dono e os admins ficam marcados.
- **Tudo o que é dito pode ser copiado** por qualquer pessoa no grupo: a criptografia de ponta a ponta deixa os servidores
  de fora, não os membros.
- **Os servidores** não leem nada e não descobrem ninguém no grupo. O seu vê os pedidos chegarem à porta do grupo, quantos
  e quando, não de quem. Os membros podem encher a fila uns dos outros com o que não pode ser lido, até o que o servidor
  aceita.

## Canais e o mural {#channels}

O **Mural**, ao lado de **Conversas** no alto da tela inicial, mostra duas coisas e nada mais: o que escrevem os canais que você
segue, e o que a sua gente escreve para você. Fica separado das suas conversas, conta sozinho as novidades, e não faz som, a menos
que você peça para um canal. Com **Tudo**, **Canais** e **Minha gente** você escolhe o que vê.

- **Escreva para a sua gente:** toque em **O que há de novo?**, escreva, adicione fotos se quiser, e escolha **Quem vê**: todos
  os seus contatos, uma das suas listas, ou as pessoas que você escolher. Cada um recebe como uma mensagem criptografada própria, e
  não vê quem mais recebeu. Corações e respostas chegam só a você. Some de todos os telefones depois de 1, 7 ou 30 dias, como você
  escolher, ou nunca. Quem vê você offline fica sabendo que você viu a publicação dele quando você escreve para ele.
- **Minha gente** guarda as suas listas, como Família. Elas ficam só neste telefone, e ninguém sabe que está em uma. Ali você
  também pode deixar de ver as publicações de alguém, sem aviso para a pessoa.
- **Siga um canal:** abra o link dele, ou escaneie o código QR. Antes de você seguir, o Erevos mostra o que é. Em um canal
  privado os outros leitores não veem você, e o dono vê um leitor sem nome, a menos que você dê um. **Com som**, no pé do
  canal, avisa de cada nova publicação; sem isso o canal fica em silêncio.
- **Crie o seu:** **Canais** → **Crie o seu canal**. Só você escreve nele. Escolha quem entra: **Quem tiver o link**, **Quem eu
  aceitar**, ou **Todos, em público**. Um novo link anula o antigo, e você pode remover um leitor.
- **Os canais privados** têm até 100 leitores, e cada publicação é criptografada para cada um separadamente, pós-quântica como
  nas suas conversas. O servidor não lê nada e ninguém diz a ele que é um canal, embora possa adivinhar. Quem chega mais tarde
  vê as últimas 10 publicações, se você deixar.
- **Os canais públicos** ficam em uma lista no servidor, onde qualquer pessoa os encontra em **Encontrar canais**. **Eles não são
  criptografados: o servidor e qualquer outra pessoa podem ler.** Cada publicação é assinada, então ninguém, nem o servidor, pode
  escrever em nome do canal nem mudar uma palavra. A busca é feita no seu telefone, e o servidor não fica sabendo o que você
  procurou. Você vê mais ou menos quantos leem, nunca quem. Não têm respostas nem corações.
- **Denunciar**, no menu de um canal público, avisa quem cuida do servidor, sem o seu nome. Ele pode retirar um canal. Em um
  servidor seu, os canais públicos ficam desligados até você ligar.

> Uma publicação apagada some dos telefones a que chegou assim que eles abrem o {=Erevos}, mas quem leu pode ter copiado. O
> mural fica no telefone que tem o espaço, ainda não nos aparelhos vinculados, e nunca mostra nada das conversas ocultas.
> Precisa desta versão do {=Erevos} dos dois lados.

## Como o Erevos escolhe o caminho {#paths}

Quando você envia uma mensagem, o Erevos escolhe o caminho sozinho:

1. **O celular da pessoa está perto** (o topo da conversa diz **Por perto**): ela vai pela conexão por perto, e também
   pelo servidor quando há um.
2. **Senão, com um servidor:** ela vai pelo servidor, e uma mensagem curta também vai para os celulares com {=Erevos}
   conectados por perto, para que o da pessoa possa responder por perto se for um deles. Se o servidor não estiver
   acessível, essa cópia é a que vale, e esses celulares também a levam ao servidor do seu contato, como em
   [Conversar com um celular por perto](#nearby).
3. **Senão, sem servidor,** ela vai para os celulares com {=Erevos} conectados por perto, como no 2.
4. **E por LoRa,** quando há um rádio configurado e o servidor não pôde pegar um texto, como em
   [Por um rádio LoRa](#lora). Sem nenhum caminho, a mensagem aguarda, marcada **Aguardando**, e vai sozinha assim que
   houver um, como em [Enviada, chegou e lida](#relay); uma linha abaixo da conversa diz por quê.
5. [~] **E por SMS,** por último, quando você ativou isso para aquele contato e nada mais levou um texto, como em
   [SMS](#sms).

Todo caminho é criptografado de ponta a ponta: nenhum servidor e nenhum celular no meio consegue ler o que você envia.

**Caminhos**, em **Configurações** → **Servidor e redes**, mostra cada caminho de relance. No topo diz em uma palavra se suas mensagens estão saindo agora: **Enviando**; **Conectando…**, enquanto o servidor é consultado pela primeira vez ou o Tor inicia; **Aguardando**, quando um caminho está ligado mas agora não alcança ninguém; ou **Sem conexão**, quando nenhum caminho está ligado. Quando algo as segura, **O que fazer primeiro** diz o quê, com um botão para onde isso se faz: configurar um servidor quando nada leva as mensagens, ou verificar a internet do celular quando o servidor não responde{~, ou tornar o Erevos o app de SMS quando o SMS está ligado mas o Erevos não é o app de SMS}. Depois diz quantas mensagens suas estão esperando para sair, com um ponto laranja para cada uma, e mostra um cartão para o servidor, o Nostr, os celulares por perto, o LoRa{~, o SMS} e o Tor, cada um com como está agora e uma linha embaixo, cheia quando funciona, fraca quando está ligado mas agora não alcança ninguém, e tracejada quando está desligado. O cartão dos celulares por perto nomeia seus contatos que estão por perto agora{~; o do SMS, aqueles para quem ele está pronto e aqueles que ele não alcança, sem número vinculado}. Um cartão abre as configurações do seu caminho. Mostra só o espaço aberto, nunca as conversas ocultas nem seus contatos. Na tela inicial, a linha abaixo da barra de cima também é **Caminhos**, depois que um servidor é definido: um ponto para cada caminho, a palavra, e quantas mensagens suas esperam; um toque abre. Quando não dá para alcançar o servidor por um tempo, um aviso abaixo dessa linha diz isso: **Agora só saem textos**, com os caminhos que ainda os levam, já que fotos, arquivos e mensagens de voz esperam o servidor; ou **Agora nada sai**. Quando ele volta a responder, **Tudo volta a sair** aparece por alguns segundos. Um toque no aviso abre **Caminhos**, e **✕** o esconde até que diga outra coisa.

| Linha abaixo da conversa | O que fazer |
| --- | --- |
| **Enviada por perto, criptografada de ponta a ponta.** | Nada: o celular da pessoa está perto e já a tem. |
| **Enviada pelo servidor, criptografada de ponta a ponta.** | Nada: ela está a caminho. |
| **Enviada aos celulares com {=Erevos} por perto, criptografada de ponta a ponta, porque o servidor não estava acessível.** | Ela só chega se um deles for o da pessoa: espere o **✓✓**, ou verifique o servidor. |
| **… Se o celular da pessoa não estiver entre eles, eles a entregam ao servidor dela assim que tiverem internet, e este celular também.** | Nada: ela chega assim que um deles, ou este celular, tiver internet. Espere o **✓✓**. |
| **Enviada por LoRa, criptografada de ponta a ponta, porque o servidor não estava acessível.** | Ela chega se o {=Erevos} da pessoa tiver um rádio na mesma malha, ao alcance: espere o **✓✓**, ou verifique o servidor. |
[~] | **Foi por SMS, criptografada de ponta a ponta, porque nada mais conseguia levá-la.** | Nada: custa SMS, e a operadora vê que você escreveu para o número dele. **✓✓** chega assim que o servidor ou o Nostr estiverem acessíveis. |
| **Aguardando. O servidor não está acessível (ou Não há servidor), e o celular da pessoa não está por perto.** | Nada: ela sai sozinha assim que o servidor ou o celular da pessoa por perto puder recebê-la, e então mostra **✓**. Sem servidor, preencha o endereço dele, como em [Conversar por um servidor](#relay), ou chegue perto do celular da pessoa. |
| **Aguardando. É longa demais para LoRa.** | Nada: ela sai assim que o servidor ou o celular da pessoa por perto puder recebê-la. Ou envie-a em partes mais curtas. |
[~] | **Aguardando. É longa demais para SMS.** | Nada: ela vai assim que o servidor ou o celular dele por perto puder levá-la. Ou envie em partes mais curtas. |
| **Não enviada. O servidor não tem mais a fila deste contato.** | Peça que ele escreva para você, ou peça o novo link de contato dele. |
| **Esta versão não consegue criptografar, então as conversas pelo servidor estão desativadas.** | Compile o app de novo: esta versão é mais antiga que a criptografia dele. |

**Sua rede,** no fim de **Caminhos**, conta o que saiu e chegou por cada caminho desde que o espaço abriu: o servidor, Tor, Nostr, os celulares por perto e LoRa. Fica
só na memória e não diz nada sobre para quem era.

## O Erevos nos seus próprios servidores {#own-servers}

O Erevos não precisa dos servidores de quem o faz. Os do LPHL são só o que ele oferece primeiro: para cada coisa abaixo você pode usar o seu, pelo app, sem instalar mais nada no celular.

- **Mensagens, fotos e arquivos:** esperam, com criptografia de ponta a ponta, num servidor pequeno. Para usar o seu, ou o do seu grupo: em **Adicionar um contato**, **Não tenho convite**, depois **Tenho um servidor meu**, e digite o endereço dele e o código que você recebeu. Mais tarde, esses dois são o endereço do servidor e o token em **Para usuários avançados**.
- **Chamadas:** nada mais para ajustar. O servidor de chamadas vem com o seu servidor: com um servidor seu, uma chamada também passa pelo seu servidor, onde não vai direto de celular para celular (veja [Quão visível você é?](#direct)).
- **Backups:** em **Backups**, **Também para um servidor** envia cada backup, criptografado, para uma pasta num servidor que você escolhe, como o seu Nextcloud. Veja [Backups](#backup).
- [~] **A Coleção:** nas configurações dela, **Também num servidor WebDAV** guarda os arquivos criptografados dela num servidor que você escolhe. Veja [Coleção](#collection).
- **Modelos de voz e de tradução:** onde o Erevos pede para baixá-los, **Baixar de outro servidor…** recebe uma pasta web sua com os mesmos arquivos. O Erevos confere cada arquivo e recusa o que foi alterado.
- **Nenhum servidor:** **Começar sem servidor**, na mesma tela. Os textos vão então por servidores públicos do Nostr, ou direto entre celulares que estão perto. Veja [Sem nenhum servidor](#nostr).

**O que ainda chega ao LPHL:** só um celular cujo servidor é o do LPHL pergunta ao servidor web do LPHL, uma vez por dia, se saiu uma versão nova (veja [Aviso quando sai uma versão nova](#updates)); **Procurar atualizações** pergunta ao GitHub. {~Um link de contato para um site e um convite por SMS abrem|Um link de contato para um site abre} uma página no servidor web do LPHL, que não recebe nada do que o link diz: essa parte nunca sai do celular. As mesmas páginas em outro servidor também são lidas, quando você cola ou escaneia.

**Para montar um servidor você mesmo:** veja [Rodar o seu próprio servidor](#own-relay), logo a seguir.

## Rodar o seu próprio servidor {#own-relay}

Um servidor que você mesmo roda é o mais seguro, pois quem roda um servidor vê quem se conecta a ele. O código-fonte tem
tudo em \`deploy/relay\`.

- **Na sua própria rede:** rode o servidor num computador, abra a porta 7879 no firewall dele e digite
  \`ws://<endereço dele>:7879\` em cada celular. Feche a porta de novo quando terminar.
- **Na internet:** um servidor (VPS) com Debian 12 ou Ubuntu 22.04 ou posterior, um nome de domínio (ou um nome
  \`sslip.io\` gratuito) e as portas 80 e 443 abertas. Um único comando instala o servidor atrás do Caddy, com um
  certificado do Let's Encrypt e um token aleatório. Cada celular usa então \`wss://<seu domínio>\` e esse token. O
  mesmo comando configura o servidor de chamadas, que precisa também da porta 3478 e das portas UDP 50000 a 50999
  abertas.

As filas e as mensagens aguardando ficam no disco do servidor, assim como os pedaços criptografados de fotos e arquivos
até serem pegos (1024 MB juntos no máximo), então um reinício não perde nada, e nenhum pedido é registrado.
As mensagens enviadas para mais tarde também ficam lá até o horário delas, 10.000 ou 256 MB no máximo: o servidor vê
quando cada uma deve sair, não o que ela diz.

**Por quê:** o que o servidor guarda tem limites, para que os celulares que o usam não possam encher o disco ou a
memória dele.

**A própria chave:** o arquivo de chave do servidor (\`EREVOS_RELAY_KEY\`, que o único comando configura) é o que ele
prova em cada conexão, então os celulares o reconhecem por essa chave e não pelo certificado (veja
[A própria chave do servidor](#relay)). Guarde esse arquivo, também nos backups: com um novo, todo celular que conhecia a
chave antiga recusa o servidor até alguém tocar em **Ele tem uma chave nova** nele.

**Convites:** o servidor pode dar a cada celular um token próprio, num arquivo de tokens, e então deixar esses celulares
convidarem mais, cada convite para um celular (veja [Convites para o servidor](#relay)). Ative isso com
\`EREVOS_RELAY_INVITES=on\` ao lado de \`EREVOS_RELAY_TOKENS\`; o servidor então grava ele mesmo as linhas dos celulares
convidados nesse arquivo, com quem os convidou e quando, e tirar uma linha corta esse celular, só ele: os celulares que
ele convidou ficam com as deles, então para tirá-los também, apague cada uma das linhas deles (cada uma diz quem o
convidou). Ele deixa entrar 100 celulares por convite no máximo (\`EREVOS_RELAY_MAX_INVITED\`). \`erevos-servidor free-line
NOME\`, rodado com o servidor parado, torna uma linha uma das suas: o celular que a convidou não pode mais revogá-la, e ela
não conta mais entre os 100. Um celular que vem com o token do servidor (\`EREVOS_RELAY_TOKEN\`) pede uma vez uma linha
própria, que o servidor acrescenta como uma das suas, dizendo que veio com o token do servidor e quando, 50 por dia no máximo:
assim você pode distribuir esse token, apagar a linha de qualquer celular, e depois trocar o token sem cortar os outros.
\`deploy/relay/README.md\` explica como.

**Login:** com um arquivo de tokens, o servidor também pode deixar os celulares entrarem com um provedor OpenID Connect,
como o Authentik, em troca de um token próprio, e verifica cada conta a cada hora, tirando os celulares dela depois de
3 dias sem resposta e de mais duas verificações de cada celular que falhem com uma hora de intervalo (veja
[Entrar no servidor](#relay)). Um navegador pode iniciar 10 logins por minuto. Com \`EREVOS_RELAY_OIDC_GROUP\`, só as
contas desse grupo podem. Precisa de um cliente no provedor, algumas configurações, e de \`/signin/\` repassado ao
servidor como HTTP simples: \`deploy/relay/README.md\` explica como.

> Nunca publique o token onde outros possam lê-lo. Quem roda o servidor vê os endereços IP que se conectam, os ids das
> filas, e quando e quanto chega. Não consegue ler as mensagens, que são criptografadas de ponta a ponta.

## Servidor de casa {#home-relay}

Em **Configurações** → **Servidor e redes** → **Servidor de casa**, um espaço pode ter um segundo servidor com uma fila
própria: um em casa, num Raspberry Pi ou num computador velho, ou qualquer outro servidor em que você confie. É opcional.

- **O que ele faz:** o seu link de contato e cada mensagem informam essa fila ao lado do seu servidor. Enquanto o seu
  servidor não está acessível, os contatos escrevem ali, e o Erevos pega o que chega ali a cada olhada. O que você envia
  passa por ele quando o seu próprio servidor está fora do ar.
- **Como configurar:** rode um servidor como em [Rodar o seu próprio servidor](#own-relay), digite o endereço dele (e o
  token, se ele tiver um) e escolha **Salvar**. Os contatos ficam sabendo dele pela sua próxima mensagem para eles, ou
  pelo seu novo link de contato.
- **O que ele vê:** o mesmo que o seu servidor vê, o endereço deste celular quando ele pega mensagens (mas não quando ele
  só é alcançado pelo Tor), e quando e quanto chega. As conversas ocultas não o usam.
- **Só por Tor:** um interruptor para cada servidor de casa. Esse servidor nunca vê o endereço deste celular, seja qual for a
  configuração do Tor para o resto. Sem token digitado, ele dá um token por um cupom: o seu servidor, o do próprio espaço,
  assina o cupom às cegas, então nenhum dos dois servidores consegue saber de quem é o token. O cupom é usado até uma hora depois de assinado, num momento ao acaso, de modo que os horários que os dois servidores viram não combinam, e o token vem do
  servidor de casa dentro de uma hora. O token dura 90 dias, e o Erevos pega um cupom novo sozinho num dia ao acaso entre o dia 30 e o dia 60. Um
  limite: com poucos celulares em um servidor, quem cuida dos dois ainda poderia adivinhar só pelos horários. Assim, dois
  espaços (veja [Segunda senha](#second)) podem usar cada um o servidor do outro como servidor de casa, e nenhum servidor os liga
  entre si. Os dois servidores precisam ter os cupons ativados, e é preciso uma versão com Tor, no Android (veja
  [Pelo Tor](#tor)).
- **Automaticamente pelo seu servidor:** um interruptor, ligado a menos que você o desligue, em todos os aparelhos.
  Quando o seu servidor nomeia um servidor pareado com ele (quem o administra configura isso), um espaço sem servidor
  de casa pega esse sozinho, com o token dele de um cupom: nada para digitar, e nada a fazer quando o seu servidor
  nomear outro. Ele é alcançado como o espaço alcança o seu servidor: direto em **SPEED** e **ANONYMOUS**, e só por
  Tor em **INVISIBLE** (veja [Quão visível você é](#direct)). Direto, esse servidor também vê o endereço deste
  aparelho, e o cupom é assinado e usado na hora, então quem cuida dos dois servidores poderia saber que é o mesmo
  aparelho. Para que não possa, ligue **Só por Tor** (Android) para esse servidor: o Erevos larga então o lugar dele
  ali, com o que ainda estiver esperando nele, e pega um novo pelo Tor, o que pode levar até um dia. Se você escolher
  INVISIBLE depois, o endereço fica escondido a partir daí, mas o lugar continua o mesmo. A versão 3.0.2 (Lite 3.2.2)
  ligou o interruptor uma vez em cada espaço, também onde estava desligado; quem já o usava por Tor continua assim.
  Desligá-lo larga o servidor de casa que ele pegou, e remover o servidor de casa à mão desliga isso para esse espaço;
  um servidor de casa que você digitou fica como está. Posições ocultas nunca pegam um assim. Se as suas conversas
  ocultas usam esse mesmo servidor, desligue isto ou escolha outro para elas: um servidor que visse as duas filas
  poderia ligá-las entre si.
- **Para as conversas ocultas:** cada posição oculta pode ter um servidor de casa próprio, em **Para usuários avançados**
  na tela dela sem nenhuma conversa escolhida, enquanto ela está aberta. Ele fica guardado só com aquela posição,
  selado com o PIN dela, então o espaço não sabe nada dele, e é consultado enquanto a posição está aberta. Use um
  servidor diferente do do espaço: um servidor que visse as duas filas as ligaria entre si.

**Mais de um:** **Adicionar outro servidor de casa** dá até mais dois, cada um com sua própria fila, por exemplo um em
casa e outro na casa de um amigo. Os contatos tentam na ordem mostrada, e o Erevos pega o que chega em cada um. Seu
link de contato cita os outros só enquanto continua curto o bastante para um código QR; o resto chega aos contatos com
sua próxima mensagem. Um contato com um {=Erevos} mais antigo usa só o primeiro.

## VPN do app {#vpn}

Em **Configurações** → **Servidor e redes** → **VPN do app**, o Erevos manda o que envia pelo seu próprio
provedor de VPN, enquanto o resto do celular continua como estava: não é preciso uma VPN para o celular inteiro, e a
que você talvez já tenha ali não é substituída. Os servidores veem então o endereço da VPN, não o seu. Uma só
configuração para o app inteiro: cada espaço, e as conversas ocultas dele, vão pelo mesmo caminho. Fica desligada
enquanto você não a definir.

1. Toque em **Escolher um arquivo .conf** ou **Escanear um código QR**: seu provedor de VPN entrega uma configuração WireGuard
   como um arquivo pequeno ou como um código QR (Proton VPN, Mullvad e outros; seu próprio servidor também).
2. Ou, em **Proxy**, digite o endereço e a porta de um proxy SOCKS5 ou HTTPS, com nome e senha se ele pedir, e
   toque em **Testar e salvar**: um proxy que não responde não fica ligado. **Escanear um código QR** ali preenche tudo a partir de um link socks5://, https:// ou ss://. No Android também pode ser um servidor **Shadowsocks** 2022, como o proxy de um servidor Erevos: endereço, porta, criptografia e chave. O caminho até ele é criptografado com a chave, e o relógio do telefone precisa estar certo com margem de 30 segundos.
3. Ligue a chave no topo. Ela diz **Conectada** assim que a VPN responde.
4. Toque em **Verificar agora** para ver que endereço o servidor de chamadas vê: só diz depois de perguntar. Num espaço em que o Tor está ligado ele não pergunta: ali o servidor não vê nenhum dos dois endereços.

- **Nunca sem a VPN** fica ligado enquanto você não desligar (até você adicionar uma VPN ele aparece desligado e não pode ser mudado): quando a VPN cai nada sai, o que você envia
  espera no celular, criptografado, e um aviso diz isso, com **Conectar de novo**. Desligado, o Erevos vai direto
  enquanto a VPN está caída, e os servidores veem seu endereço de internet. Uma coisa ele não segura: com um arquivo WireGuard que manda só alguns endereços pela VPN, os outros vão direto, como o arquivo pede.
- **Proxy reserva:** em WireGuard você pode adicionar, ao lado do arquivo, um proxy SOCKS5, HTTPS ou
  Shadowsocks 2022, digitado ou a partir do código QR (**Escanear um código QR** nesse cartão), como é o proxy de um
  servidor Erevos. Quando o
  servidor WireGuard não responde, o Erevos passa por esse proxy, e volta sozinho ao WireGuard assim que ele
  responder; enquanto isso a tela diz. Com **Nunca sem a VPN** ligado, nada sai direto mesmo que os dois caiam.
  Desligado, se um proxy Shadowsocks é alcançado mas não responde, como com uma chave errada, também não sai nada.
  Ele não é testado antes de ser necessário. Só no celular.
- **Mais de um:** um arquivo WireGuard, um proxy e um caminho DNS ficam salvos lado a lado no celular: adicionar um não
  apaga os outros. Em **Qual o Erevos usa**, toque no que quiser; os outros esperam, e nada passa por eles. **Remover esta
  VPN** apaga só o da aba aberta.
- **Caminho DNS,** no celular, para uma rede que não deixa sair nada além de consultas de nomes: em **Caminho DNS**
  digite a zona e a chave que quem mantém um servidor Soar te dá, e toque em **Testar e salvar**. O que o Erevos
  envia vai então dentro de perguntas e respostas DNS, pelos servidores de nomes da rede onde você está e públicos,
  até esse servidor, que o abre de lá. Os servidores de nomes veem só que um nome da zona dele é consultado; o
  caminho é criptografado até o servidor, reconhecido pela chave dele, e o que o Erevos envia continua
  criptografado de ponta a ponta dentro dele. É lento, para mensagens e não arquivos, e as chamadas podem não
  passar. Com **Nunca sem a VPN** ligado, nada sai direto enquanto o caminho não chega ao servidor dele. A zona e a
  chave do servidor Soar do próprio Erevos já estão lá. **Caminho DNS quando nada sai**, depois que você permitiu, abre esse caminho sozinho quando por dois minutos nem o seu servidor nem o Nostr são alcançados e a sua
  VPN não está ativa; um aviso no início diz isso enquanto ele está aberto, e ele se fecha sozinho assim que o caminho
  habitual se abre de novo. Nunca enquanto o Tor está ativo, para o espaço, uma conversa ou uma conta, nem com **Nunca
  sem a VPN** ligado. Ele nunca abre sozinho antes de você permitir: na primeira vez, a tela inicial pergunta e diz o que isso custa: uma rede que vigia percebe por essas perguntas DNS que este celular tem o Erevos. A sua resposta fica guardada, e a chave a muda.
- **O que passa por ela:** mensagens, fotos e arquivos, mapas, backups para um servidor e atualizações. As
  notificações com o Erevos fechado, onde um app UnifiedPush as traz, são desse app: ele se conecta ao servidor
  dele por conta própria, fora desta VPN.
- **As chamadas também passam por ela,** num celular: só pelo servidor de chamadas, alcançado pela VPN, e nunca
  direto entre os dois telefones, então o outro lado e o servidor de chamadas veem o endereço da VPN. Uma chamada
  pode levar um momento a mais para conectar. Se o servidor de chamadas não for alcançado assim, a chamada não é
  feita, e uma que chega é anotada como perdida, com o motivo. Num computador não há chamadas enquanto a VPN está
  ligada. {+Nas conversas Matrix a chamada mais antiga passa por ela. O Element Call não: enquanto a VPN está ligada, pergunta
  primeiro, de cada vez, se queres ligar ou atender sem a VPN, porque então a outra pessoa e o servidor da chamada veem
  o teu endereço real; as mensagens ficam na VPN. Em INVISIBLE, ou com **Nunca sem a VPN** ligado, não há
  nenhuma chamada assim.}
- **O Tor também passa por ela,** no celular: num espaço em que o [Tor](#tor) está ligado, o Tor alcança a própria rede e as suas pontes pela VPN, então o servidor da VPN só vê que você usa o Tor. As pontes Snowflake alcançam as delas por UDP, que esta VPN não leva, por isso não são usadas enquanto ela está ligada, e as pontes automáticas tentam os outros caminhos. Com **Nunca sem a VPN** ligado, o Tor também espera enquanto a VPN está caída. Celulares por perto, seus próprios aparelhos na mesma rede Wi-Fi e LoRa não usam a
  internet de jeito nenhum.
- **Aparelhos de casa fora da VPN**, desligado enquanto você não ligar, alcança direto os endereços da sua rede de
  casa: um servidor ou um disco em casa, que uma VPN normalmente não consegue alcançar.
- **Pós-quântico:** as chaves do próprio WireGuard não são: quem gravar o túnel agora poderia abri-lo com um
  computador quântico construído depois, até o que o Erevos envia lá dentro, que é criptografado à parte, de forma
  pós-quântica nas conversas e nos grupos pequenos. Um arquivo com **PresharedKey** mistura também essa chave. Com
  um arquivo da **Mullvad**, o {=Erevos} combina sozinho uma chave pós-quântica com o servidor dela antes que qualquer
  outra coisa passe; se o servidor não responder em alguns segundos, o túnel funciona sem ela. A tela da
  VPN diz qual você tem, com qualquer provedor, e o início diz uma vez para cada arquivo quando a VPN se conectou sem
  chave pós-quântica.
- **Num computador** o app aceita um proxy SOCKS5 ou HTTPS, ainda não um arquivo WireGuard, e ali nada passa por
  fora de um proxy que não responde. **Num navegador** o Erevos não consegue definir uma VPN para si: use a extensão
  de navegador do seu provedor de VPN, que faz o mesmo só para o navegador.

**Por quê:** uma VPN para o celular inteiro faz todos os apps passarem por ela, e o Android só permite uma por vez.
Esta é só para o Erevos, então funciona ao lado de qualquer outra, ou sem nenhuma. O arquivo contém sua chave: o
Erevos o guarda criptografado, só neste aparelho, e nenhum backup o leva.

## Pelo Tor {#tor}

Em **Configurações** → **Servidor e redes** → **Tor**, **O que passa pelo Tor** escolhe quais pedidos deste espaço aos
servidores dele passam pela rede Tor. Cada espaço tem a sua própria escolha:

| Opção | O que passa pelo Tor |
| --- | --- |
| **Nada** | A menos que você mude. O servidor e os servidores do Nostr veem o endereço IP do seu celular para tudo. |
| **Mensagens** | O que você escreve, e o que diz algo aos seus contatos, como que uma mensagem foi lida. Imagens, arquivos e mensagens de voz vão direto, o que é mais rápido: para eles o servidor vê o endereço IP do seu celular. |
| **Tudo** | Os arquivos também. Nada vai para um servidor sem o Tor. |

**Por quê:** um espaço novo começa com **Nada**, pois o Tor deixa as mensagens mais lentas; um espaço feito antes
mantém a sua escolha. Com **Mensagens**, o que você escreve fica escondido pelo Tor e nunca espera por ele, enquanto
imagens, arquivos e mensagens de voz, que são grandes, vão direto e por isso mais rápido.

- **Ativar o Tor:** de **Nada** para **Mensagens** ou **Tudo**, o Erevos pergunta antes **Ativar o Tor?** e diz que as
  mensagens ficam mais lentas; **Cancelar** mantém **Nada**.

- **Uma só conversa pelo Tor:** numa conversa do Erevos, **Detalhes** → **Pelo Tor** envia as mensagens e os arquivos
  dessa conversa só pelo Tor, em circuitos do Tor próprios, seja qual for a escolha deste espaço; fica desativado a
  menos que você ative. O servidor então não vê o endereço IP do seu celular para essa conversa, e nenhuma saída do Tor a
  leva junto com outra conversa. É mais lento, e o que sai espera enquanto o Tor inicia. As chamadas não passam pelo
  Tor. As conversas ocultas também o têm, cada uma nos seus próprios **Detalhes**.
  É igual nos seus dispositivos conectados: ativado ou desativado em um, fica assim em todos. Num dispositivo sem Tor,
  como o app web, essa conversa não envia nada enquanto estiver ativado.
  Vale também para os textos Nostr dessa conversa e para as fotos e os arquivos dela em servidores de arquivos Nostr,
  mesmo quando a escolha deste espaço é **Nada**: o Tor é iniciado para eles e nada vai direto. Até o seu contato
  escrever pela primeira vez na fila própria da conversa, as primeiras mensagens dele chegam à fila do espaço, que é
  lida do jeito que o espaço diz. Veja [Quem vê o seu endereço de internet](#ip).

- **O que ele esconde:** o servidor não vê mais o endereço IP do seu celular, só uma saída do Tor (ou nada, para um servidor
  com endereço \`.onion\`). A sua operadora ou a rede Wi-Fi só veem que você usa o Tor, não qual servidor.
- **O que ele custa:** o que passa pelo Tor chega e sai mais devagar, e o primeiro início do Tor demora um pouco. A
  tela mostra até onde o Tor chegou. Para poupar a bateria, o Erevos envia o preenchimento reduzido que o Tor criou
  para celulares: o tráfego de enchimento que o Tor envia para esconder quando você fala vai a cada 9 a 14 segundos,
  não a cada poucos, e nenhum chega ao celular.
- **O que ele não cobre:** as chamadas, cujo som e imagem vão direto entre os celulares ou pelo servidor de chamadas; os
  celulares por perto{~ e o SMS}, que não usam a internet.
- **Só no Android:** o {=Erevos} num computador e o app web ainda não têm Tor, então ali tudo vai direto.

> Com **Mensagens**, uma mensagem nunca espera pelo Tor: uma que o Tor não conseguiu levar ao servidor vai direto na
> hora, e também as mensagens enquanto o Tor inicia, ou por um minuto depois de ele não conseguir chegar ao servidor;
> então o Tor é tentado de novo. Com **Tudo**, nada vai para um servidor sem o Tor: quando o Tor não consegue chegar ao
> servidor, a mensagem espera e é tentada de novo; o Erevos nunca volta sozinho para a sua própria conexão.

### Pontes

Onde o próprio Tor está bloqueado, **Pontes** na mesma tela deixa o Tor chegar à rede dele por pontes. Fica em **Sem
pontes** a menos que você escolha, cada espaço tem a sua escolha, e só conta enquanto algo passa pelo Tor.

| Opção | O que é |
| --- | --- |
| **Automático** | O Erevos tenta os caminhos um por vez até o Tor conectar: direto, as pontes obfs4, Snowflake, depois suas próprias linhas, se tiver. Lembra por 30 dias o que funcionou no Wi-Fi e nos dados móveis, e tenta ele primeiro; em outra rede procura de novo. Com **Minha rede é vigiada** ligado, nunca tenta direto, e a rede vê só uma ponte. |
| **obfs4** | As pontes obfs4 que vêm com o Tor Browser. Para quem vigia a rede, o Tor parece bytes aleatórios. Um censor que as conheça pode bloqueá-las. |
| **Floco de neve** | Pelos navegadores de voluntários, via WebRTC, como passa uma videochamada. Para encontrar um, o Erevos pergunta ao broker do Snowflake por uma CDN, atrás do nome de outro site, e servidores STUN dizem ao celular o próprio endereço dele: eles veem esse endereço, nunca as suas mensagens. Mais lento, e difícil de bloquear. |
| **Minhas** | Linhas de pontes de bridges.torproject.org, de bridges@torproject.org por e-mail, ou de @GetBridgesBot no Telegram, coladas uma por linha; depois toque em **Usar estas pontes**. Funcionam pontes obfs4, Snowflake, WebTunnel, meek e simples. |

- **Só por elas:** com pontes, o Tor nunca vai direto aos relays dele. Quando nenhuma ponte responde, com **Tudo** as
  mensagens esperam, como quando o Tor não consegue chegar ao servidor; com **Mensagens** elas vão para o servidor sem o Tor
  até uma responder. Linhas que não são pontes não são aceitas, e o Tor fica desligado.
- **Verificar minha conexão**, embaixo, diz se o Tor conecta, e por qual caminho, nunca o endereço do celular. Com
  **Automático**, procura de novo desde o começo.
- **Trocá-las** enquanto o Tor roda fecha as conexões dele e as refaz do novo jeito.
- **Só no Android:** o app traz o lyrebird, o próprio programa do Tor para obfs4, Snowflake, WebTunnel e meek. Um
  computador e o app web ainda não têm Tor, então também não têm pontes.

## Pelo Nostr {#nostr}

Em **Configurações** → **Servidor e redes** → **Nostr**, **Textos pelo Nostr** fica **Ativado** a menos que você mude.
Então o que você escreve para um contato cujo {=Erevos} também lê no Nostr passa primeiro pelos seus servidores: o seu servidor,
depois os servidores de casa do contato, depois o seu servidor de casa; e por servidores do Nostr públicos só quando nenhum deles o
aceitou. Cada espaço tem a sua própria escolha, e os seus próprios servidores do Nostr.

- **Como é selado:** criptografado de ponta a ponta como sempre, depois selado mais uma vez para uma chave que o seu
  contato deu só a esta conversa, e assinado por uma chave feita para aquele único texto (um gift wrap NIP-59). Os
  servidores do Nostr veem que alguém escreveu para uma chave que não nomeia ninguém, quando, e de que tamanho; não quem
  escreveu, nem para quem. O seu servidor não vê o que foi por esse caminho.
- **O que os servidores do Nostr podem saber:** o seu celular pede a cada um deles todas as chaves dele de uma vez:
  um servidor pode saber que essas chaves são lidas juntas. Pelo Tor, nunca de onde: cada servidor é acessado por circuitos
  do Tor próprios, então nenhuma saída do Tor leva o que vai para dois deles, e nenhum pode saber que é de um mesmo
  celular. Com **Nada** vai direto, então eles veem o endereço IP do seu celular, mas ainda não quem escreveu para quem.
  Alguns servidores recusam algumas saídas do Tor, e algumas saídas não conseguem chegar a um servidor: depois de uma falha
  assim, a próxima tentativa passa por outra saída.
- **Como vai:** com **Nada**, os textos vão direto aos servidores do Nostr. Com **Mensagens**, pelo Tor quando o Tor está
  pronto, e pelo seu servidor enquanto o Tor inicia. Com **Tudo**, só pelo Tor. Quando a via muda, as conexões Nostr se
  fecham e se abrem de novo pela via nova.
- **Nostr pelo Tor:** na tela **Nostr**, **Nostr pelo Tor** fica **Desativado** a menos que você ative. **Ativado**, o
  Erevos acessa os servidores do Nostr e os servidores de arquivos Nostr só pelo Tor e inicia o Tor para isso, mesmo quando o
  Tor do espaço é **Nada**; um texto que vai para lá espera enquanto o Tor inicia. Isso só acrescenta o Tor: com o Tor
  ativado para o espaço, o Nostr passa pelo Tor seja o que for que isto diga, e uma conversa com **Pelo Tor** passa
  pelo Tor seja o que for que isto diga. Veja [Quem vê o seu endereço de internet](#ip).
- **Os servidores:** relay.damus.io, nos.lol e relay.primal.net a menos que você os mude; você pode acrescentar os seus,
  cinco no máximo. Os seus contatos ficam sabendo dos servidores em que você lê, e escrevem para você ali; basta que um
  aceite um texto.
- **O que fica no seu servidor:** chamadas, reações, e as marcas de que uma mensagem chegou ou foi lida; e o que você escreve para contatos cujo {=Erevos} não lê no Nostr. Imagens, arquivos e mensagens de voz vão pelo seu servidor quando há um entre vocês; sem servidor entre vocês, vão também pelo Nostr (veja Sem nenhum servidor), e também o que estabelece uma chamada, com **SPEED**.
- **Por onde foi:** segure uma mensagem: o menu dela diz **Foi pelo Nostr** ou **Veio pelo Nostr** quando um servidor do Nostr
  a pegou. De agora em diante ela também diz **Foi pelo servidor**, **Veio pelo servidor**, **Foi para o telefone dele por
  perto**, **Veio de um telefone por perto** ou **Foi por LoRa**; uma mensagem de antes não diz nada. A nota abaixo das
  mensagens também diz **Enviada pelo Nostr**. Dois celulares lado a lado trocam textos por perto primeiro, depois
  pelos servidores; o Nostr leva um texto só quando os servidores não o aceitaram.
- **O que os servidores fizeram por último:** a tela **Nostr** mostra, para cada servidor, se ele aceitou o último texto que
  recebeu e quantos segundos depois, ou por que não, e se o seu celular lê nele. Isso fica guardado só neste celular,
  até o Erevos fechar. Um texto nunca espera pelos servidores do Nostr enquanto os seus servidores o aceitam.
- **Num computador, no app web e no Sailfish OS:** ali não há Tor, então o Erevos acessa os servidores do Nostr
  diretamente, como acessa o seu servidor, e eles veem o endereço de internet desse dispositivo; ali ele lê enquanto o
  Erevos está aberto. Com **Tudo** para o espaço, ou com **Nostr pelo Tor** ativado, como o backup de um celular pode
  trazê-lo, ele não acessa nenhum ali, e a tela **Nostr** diz isso.

**Por quê:** os servidores do Nostr são públicos, então, com o Tor ativado no espaço, o Erevos os acessa pelo Tor, e eles nunca
ficam sabendo onde está o seu celular; com **Nada** os acessa direto. Só os textos vão para lá, como reserva dos seus
servidores: um texto que foi para lá passa de novo pelo seu servidor, caso não chegue, enquanto as marcas de que uma mensagem
chegou ou foi lida não teriam nenhuma, e uma mensagem enviada para mais tarde precisa do seu servidor para guardá-la até o
horário dela. Sem servidor entre vocês, imagens, arquivos e mensagens de voz vão para lá também (veja Sem nenhum servidor).

> Um texto que passou pelo Nostr passa de novo pelo seu servidor se o celular do seu contato não disser em cinco minutos
> que ele chegou, e o contato o vê uma vez. Quando nem os seus servidores nem nenhum servidor do Nostr o aceitam, ele espera e vai
> de novo, como qualquer mensagem.

- **As conversas ocultas:** elas também leem no Nostr, enquanto estão abertas, e fechadas também enquanto **Receber
  quando fechadas** está ativado para elas e o espaço está aberto (veja [Conversas ocultas](#hidden)). Fechadas,
  ainda mostram "New message": a cada texto pelo Nostr, o seu contato também envia ao seu servidor um sino, uma mensagem
  que não diz nada, que o seu servidor conta como uma, como antes. Sem servidor, o link de contato e o código QR delas dizem
  onde elas leem no Nostr, com uma chave só daquela posição, e textos, reações e as marcas de que uma mensagem chegou
  vão para lá, como de um celular sem servidor.

### Sem nenhum servidor {#nostr-only}

Um celular sem servidor, sem convite e sem conta LPHL ainda pode começar: o link de contato e o código QR dele dizem onde
ele lê no Nostr, e isso basta para conversar.

- **Para começar:** em **Adicionar um contato**, em **Para usuários avançados**, toque em **Começar sem servidor**, depois em
  **Mostrar meu código QR** ou **Compartilhar meu link de contato**, e dê para alguém que usa o {=Erevos}. Quem o
  adiciona escreve para você pelo Nostr, e aparece como solicitação de mensagem, que você aceita. Você também pode
  adicionar o link ou o código QR da pessoa, do mesmo jeito.
- **O que vai:** textos, figurinhas, reações, edições, e as marcas de que uma mensagem chegou ou foi lida, tudo pelo Nostr; e fotos, arquivos e mensagens de voz. Uma mensagem de voz vai em wraps como um texto. Uma foto de até 3 MB vai em pedaços de 32 KB, um wrap cada, enviados antes da mensagem que a oferece; o outro celular os guarda, criptografados com o resto do espaço ou das conversas ocultas para os quais vieram, até chegarem todos, quatro dias no máximo. Uma foto maior, um vídeo ou qualquer outro arquivo, de até 20 MB, vai como um só blob, cifrado no celular, para um servidor de arquivos Blossom (blossom.primal.net, blossom.band ou nostr.download), pelo Tor como diz a escolha de Tor do espaço (direto com **Nada**): o servidor guarda só o que não consegue ler. Grupos precisam de um servidor, ou do outro celular por perto. As chamadas são preparadas pelo Nostr e vão direto de celular para celular com **SPEED** (veja [Quão visível você é?](#direct)); com **ANONYMOUS** precisam de um servidor ou do outro celular por perto, e com **INVISIBLE** não há nenhuma. As conversas ocultas também funcionam assim, só pelo Nostr, mas uma chamada ali precisa de um servidor ou do outro celular por perto (veja [Conversas ocultas](#hidden)).
- **Quando não chega:** os servidores do Nostr guardam um texto por dois dias. Até o celular do seu contato dizer que ele
  chegou, o Erevos o entrega de novo uma vez por dia, por duas semanas.
- **Um servidor sozinho:** quando o seu contato tem um servidor que o deixa convidar, o {=Erevos} dele envia ao seu um convite
  para esse servidor sozinho, uma vez, na conversa, quer vocês tenham se conhecido pelo Nostr ou por perto, por Bluetooth,
  Wi-Fi ou um código QR. O seu celular o aceita sozinho (com **ANONYMOUS** ou **INVISIBLE** ele pergunta antes, pois
  o servidor dele então vê o seu endereço de internet), e a partir daí os grupos também funcionam, e as chamadas conectam
  de qualquer rede, com todo mundo. Conta como um dos convites dele, e depois que você entrar, a conversa dele com você
  avisa, com **Revogar** abaixo dessa linha. Alguém cuja solicitação de mensagem você não aceitou não escolhe nenhum
  servidor para você: o convite dele espera até você aceitá-lo, uma semana no máximo.
- **Um {=Erevos} mais antigo** não lê a parte do Nostr de um link: ele só alcança você por perto, até você ter um servidor.

**Por quê:** o Nostr é só a porta de entrada. Ninguém precisa de convite para começar, e assim que um de vocês tem um
servidor, ele leva o que é grande demais para o Nostr.

## Quão visível você é? {#direct}

**Quão visível você é?** fica no alto das **Configurações**, abaixo da busca: três escolhas para quem vê o endereço de
internet (endereço IP) do seu celular, que mostra mais ou menos onde o celular está, e em qual rede. Cada espaço tem a
sua, e um espaço fica em **SPEED** até você escolher outra, a menos que o Tor esteja ligado nele. **O que muda**, logo
abaixo, abre a tela delas, que diz o que esta seção diz. As mensagens são criptografadas de ponta a ponta nas três.

- **SPEED:** os servidores e os seus contatos veem o seu endereço. O Erevos não pergunta antes do que vem a seguir: faz
  na hora. Chamadas e chamadas de vídeo com um contato vão direto de celular para celular onde podem, o jeito mais
  rápido, e por um servidor de chamadas onde não podem; sem servidor entre vocês dois, a chamada é estabelecida pelo
  Nostr. As chamadas de grupo não vão direto pela internet: vão pelo servidor de chamadas, ou entre celulares na mesma
  rede Wi-Fi.
- **ANONYMOUS:** só o servidor o vê, e o seu [servidor de casa](#home-relay) se o espaço tiver um, nunca os seus
  contatos. Antes de cada um dos casos a seguir, o Erevos diz uma vez quem veria o endereço, e você escolhe se
  continua (veja [Quem vê o seu endereço de internet](#ip)). As chamadas vão só por um servidor de chamadas, que
  esconde o endereço de cada celular do outro, ou entre dois celulares na mesma rede Wi-Fi. Uma chamada de um contato
  sem servidor entre vocês dois não toca: a conversa a mostra como perdida, e diz que **SPEED** deixa passar essas
  chamadas. O Tor só para as mensagens, ou o Nostr pelo Tor, escolhidos nas suas próprias telas, mantêm um espaço em
  ANONYMOUS.
- **INVISIBLE:** ninguém o vê. Tudo do espaço passa pelo Tor, arquivos e Nostr também: os servidores veem um endereço do
  Tor, nunca o seu, e os seus contatos não veem nenhum. As mensagens e os arquivos vão e vêm mais devagar, e a primeira
  partida do Tor demora um pouco. Não há chamadas de voz nem de vídeo, porque as chamadas não passam pelo Tor: se você
  tentar uma, o Erevos diz por quê, a chamada de um contato não toca (a conversa a mostra como perdida, em INVISIBLE), e
  uma chamada em andamento termina quando INVISIBLE é escolhido. **Tudo**, na tela do Tor (**Configurações** →
  **Servidor e redes** → **Tor**), também é INVISIBLE.

**Quem vê o seu endereço de internet com SPEED:**

- Os servidores que levam o que você envia e as suas chamadas: o seu, o do seu contato, e um para o qual um contato
  convida você.
- O celular do seu contato, numa chamada ou quando uma mensagem ou um arquivo vai direto, e os servidores auxiliares, que dizem a cada celular o seu próprio endereço.
- Um servidor que o seu contato escolheu para um arquivo.
- Os servidores públicos do Nostr, quando dois celulares se emparelham com um código de 8 dígitos.
- [~] Uma estação de rádio ou um canal de TV da Coleção, enquanto toca.
- [~] O site de onde vem a lista de números de spam, em **Telefone**.

Nenhum deles vê o que você escreve ou diz: isso continua criptografado de ponta a ponta.

**O que nenhuma delas muda:**

- As conversas definidas como **Pelo Tor** nunca se conectam direto e continuam perguntando. As conversas ocultas
  ligam e avisam **digitando…** direto também, como estas; os outros avisos delas continuam perguntando.
- O Erevos continua perguntando antes de abrir um link da web ou de mostrar a prévia de um link, e antes de trazer, de
  um servidor que este celular não usa, as mensagens de um celular ao lado deste.
- O Tor desligado na sua própria tela deixa o espaço em **ANONYMOUS**: nada se conecta direto até você escolher
  **SPEED** de novo, o que desliga o Tor, e o Nostr pelo Tor, nesse espaço.

**Bom saber:**

- **As mensagens também vão direto** (Android): enquanto a conversa está na tela e vocês dois estão com o {=Erevos}
  aberto e em **SPEED**, o que você escreve, as mensagens de voz, as reações, as edições, as exclusões e os ✓✓ vão
  direto do seu celular para o do seu contato, também nas conversas ocultas. O servidor então não vê nada disso,
  exceto cópias criptografadas para os dispositivos conectados que um de vocês tenha, e o celular do seu contato vê o
  seu endereço. O celular dele diz quando guardou cada uma; se não disser nada por 3 segundos, a mesma mensagem vai
  sozinha pelo servidor, e aparece uma vez. Segure uma mensagem para ver por onde ela foi. Elas vão pelo servidor,
  como sempre, quando o {=Erevos} está fechado ou em segundo plano lá, quando um de vocês desligou **Visto por
  último**, nos grupos, nas conversas **Pelo Tor**, a partir de computadores, com **ANONYMOUS** ou **INVISIBLE**, e
  com a VPN do app ligada.
- **As fotos e os arquivos também vão direto** (Android): vão direto do seu celular para o do seu
  contato, enquanto vocês dois estão com o {=Erevos} aberto e em **SPEED**. O que não chega a 1 MB vai como
  as mensagens, enquanto a conversa está na tela. É o caminho mais rápido, sobretudo no mesmo
  Wi-Fi. O arquivo não passa então por nenhum servidor, exceto uma cópia criptografada para os dispositivos conectados
  que um de vocês tenha, e o celular do seu contato vê o seu endereço. Onde não dá, ou se for cortado, vai pelo
  servidor, e o outro celular baixa só o que falta. Para um arquivo de mais de 32 MB, pergunta-se antes ao contato. Os
  grupos, as fotos para ver uma vez, as conversas definidas como **Pelo Tor**, os computadores e o que você envia com
  **ANONYMOUS** ou **INVISIBLE** vão sempre pelo servidor.{+ Isso vale só para as conversas próprias do Erevos: um
  arquivo em uma conversa de outra rede vai pelos servidores dessa rede.}
- **Uma chamada nem sempre consegue ir direto:** algumas redes, sobretudo as móveis, não deixam nada entrar de fora. Ela
  passa então por um servidor de chamadas, pelo qual uma chamada conecta de qualquer rede. Quando nenhum dos dois tem um
  servidor de chamadas, a tela da chamada diz **A chamada não conectou direto**, e a conversa guarda essa linha.
- **Um {=Erevos} mais antigo** toca numa chamada assim, e depois não consegue conectar.
- **Sem servidor,** o Erevos ouve uma chamada assim só enquanto lê no Nostr: no Android, se for deixado dormir para
  poupar bateria, pode perder uma; num computador, no app web e no Sailfish OS, ele só lê ali enquanto está aberto.
- **Servidores auxiliares, para usuários avançados:** para uma chamada direto de celular para celular, cada celular
  pergunta a um servidor auxiliar qual é o seu próprio endereço de internet. O servidor auxiliar vê esse endereço, uma
  vez por chamada, e nada da chamada em si. A menos que você escolha outra coisa, o Erevos pergunta primeiro ao que fica
  ao lado do seu servidor e ao que fica ao lado do servidor do LPHL, e a dois públicos, o da Cloudflare e o da
  Nextcloud, só quando nenhum desses responde. Na tela delas, com **SPEED**, **Meus próprios servidores** aceita até
  três seus, e **Nenhum** não pergunta a nenhum: uma chamada direta conecta então só onde os dois celulares se encontram
  sozinhos, como na mesma rede Wi-Fi. **Verificar agora** pergunta a eles como uma chamada faz, então eles também veem o
  seu endereço nessa hora.

## Quem vê o seu endereço de internet {#ip}

O endereço de internet do seu celular, o endereço IP dele, mostra mais ou menos onde você está e qual provedor você
usa. Não mostra o que você escreve. Quem se conecta ao seu celular o vê, a menos que a conexão passe pelo Tor.

- **O seu servidor e os servidores dos seus contatos:** eles o veem. Para escondê-lo, escolha **INVISIBLE** no alto das
  **Configurações**, ative o Tor para as mensagens do espaço (**Configurações** → **Servidor e redes** → **Tor**) ou
  **Pelo Tor** nos **Detalhes** de uma conversa. Veja [Quão visível você é?](#direct) e [Pelo Tor](#tor).

- **Os servidores do Nostr públicos e os servidores de arquivos Nostr:** eles o veem, a menos que a conexão passe pelo Tor.
  Ative **Nostr pelo Tor** em **Configurações** → **Servidor e redes** → **Nostr**, ou **Pelo Tor** para uma conversa.
  Num computador, no app web e no Sailfish OS não há Tor: ali só **Textos pelo Nostr** em **Desativado** o esconde
  deles. Veja [Pelo Nostr](#nostr).
- **Um código de 8 dígitos**, em **Está do meu lado**, **Está longe** e **Tenho o código dele**: os dois celulares se encontram nesses
  mesmos servidores públicos do Nostr, então sem Nostr pelo Tor eles veem o endereço, mas não o código nem os links de
  contato. O Erevos avisa antes da primeira vez.

- **As chamadas:** nunca passam pelo Tor, então **INVISIBLE** não tem nenhuma. O servidor de chamadas, o seu ou o do seu
  contato, vê o endereço, mas não o que é dito. Uma chamada entre celulares próximos na mesma rede fica nessa rede. Com
  **SPEED** escolhido, a chamada vai direto de celular para celular onde pode, e pelo servidor de chamadas onde não
  pode: o celular do seu contato vê o endereço nos dois casos, e também os servidores auxiliares que dizem a cada
  celular o seu.

- **Um arquivo num servidor que seu contato escolheu:** o servidor vê o endereço quando o seu celular baixa o arquivo.
  O Tor o esconde.

- **Os links da web que você abre:** o site o vê, como qualquer página da web. Para escondê-lo, abra os links no Tor
  Browser. A prévia de um link também é baixada do site dele, e o site vê o endereço do mesmo jeito.
  Com o **Pelo Tor** ligado nas prévias de links, ele não vê.

- **O servidor de um contato:** enquanto o seu espaço não tem servidor próprio, ou só um lugar emprestado em um, um
  contato pode lhe dar um lugar no dele, e ele vem com a mensagem dele. O servidor dele então vê o endereço, por isso o
  Erevos pergunta antes de aceitá-lo, a menos que o espaço esteja em **SPEED**, ou em **INVISIBLE**, que envia tudo pelo
  Tor. Se não for aceito, o convite é deixado de lado.

- **Os grupos:** uma mensagem num grupo do Erevos passa por um servidor, que vê o endereço. O Tor para o espaço o
  esconde; um grupo não tem botão próprio.

- **Backups, {~o servidor da Coleção, listas de rádio e TV, |}prévias de links e atualizações:** cada um tem a sua própria
  chave **Pelo Tor**, na sua própria tela, desligada a menos que você a ligue. Veja [Backups](#backup),
  {~[Coleção](#collection), |}[Conversar por um servidor](#relay) e [Atualizações](#updates).

- [~] **Estações de rádio e canais de TV:** cada um vê o endereço enquanto toca. **Tocar pelo Tor**, nas configurações da
  Coleção no Android, desligado a menos que você o ligue, toca-os só pelo Tor. Veja [Coleção](#collection).

Com **ANONYMOUS** ou **INVISIBLE**, o Erevos avisa uma vez antes de cada um desses casos, com o título **Seu
endereço de internet pode ser visto**, um botão **Guia** que abre esta seção e, onde pode, um botão que resolve, como
**Pelo Tor para esta conversa**. **Prosseguir** segue em frente. Para o que você envia, isso é dito uma vez para toda a
rede, não em cada conversa: depois, uma conversa ou grupo que vai sem Tor mostra só uma linha discreta acima de onde
você escreve, **Sem Tor: os servidores veem o teu endereço de internet.**, com **Pelo Tor para esta conversa** e **Guia** ao
lado.

Depois do guia, a mesma pergunta volta, e o que você estava enviando, como uma mensagem de voz ou um arquivo, espera
por ela. Uma chamada que toca aqui diz isso embaixo da chamada, e atender segue em frente. As conversas ocultas
guardam o que foi dito com elas, separado do espaço.

Com **SPEED**, como vem por padrão, ele não pergunta antes desses casos: eles vão na hora, e
nenhuma linha discreta aparece. Ele continua perguntando antes de abrir um link da web ou de mostrar a prévia de um
link{+, antes do que vai para o Matrix, o XMPP ou outros apps do Nostr}, e antes de trazer, de um servidor que este
celular não usa, as mensagens de um celular ao lado deste; e as conversas ocultas, e as conversas definidas como **Pelo
Tor**, continuam perguntando. Veja [Quão visível você é?](#direct).

Celulares próximos{~, LoRa e SMS| e LoRa} não usam a internet, então não mostram endereço de internet.

## Matrix {#matrix}

Em **Configurações** → **Servidor e redes** → **Matrix**, um espaço pode entrar numa conta Matrix, para conversar com pessoas
que usam o Element ou outro app Matrix. O Erevos fala ele mesmo com o servidor Matrix, como o Element: nenhuma ponte
fica no meio.

- **Entrar:** seu ID Matrix, como @nome:matrix.org, e a senha dele. O Erevos vira um novo dispositivo da conta,
  chamado Erevos. A sessão e as chaves do dispositivo ficam criptografadas neste espaço, e estão nos backups: depois de
  restaurar, o espaço entra de novo, como um novo dispositivo. As conversas ocultas dele podem ter uma conta Matrix
  própria, veja [Conversas ocultas](#hidden).
- **Login único:** no Android, quando seu servidor Matrix faz as pessoas entrarem em outro lugar (como o matrix.org
  pede em contas novas), **Entrar com login único (SSO)** abre o navegador nessa página, e volta para o Erevos quando
  você tiver entrado lá; um servidor com vários provedores deixa você escolher um. O navegador não passa pelo Tor,
  então essa página vê seu endereço. Como não há senha a dar, o Erevos cria as chaves de assinatura cruzada da conta
  só quando o servidor as aceita sem pedir de novo; senão, verifique este dispositivo por emoji ou código QR a partir
  de outro seu, ou digite a chave de segurança.
- **Conversas:** **Nova conversa** começa uma conversa criptografada com um ID Matrix. Os convites aparecem primeiro,
  com **Entrar** e **Recusar**. Escreva um nome em vez de um ID do Matrix para procurar pessoas no diretório de usuários
  do seu servidor Matrix, que fica sabendo quem você procurou; **Iniciar** começa a conversa com a pessoa em quem você
  tocar.
- **Grupos:** **Novo grupo**, na tela do Matrix, cria um grupo criptografado com um nome e os IDs do Matrix que você
  escrever, cada um convidado a entrar, como o Element cria um; todos nele veem quem são os outros. **Entrar num
  grupo** entra em um pelo endereço, como #name:matrix.org. Um grupo público pode não ser criptografado, e então a
  tela dele diz isso. Num grupo, **Convidar** convida outra pessoa, se o grupo deixar.
  Ao digitar **@** num grupo aparecem os membros; uma mensagem cita quem foi escrito por inteiro, e os apps dessas
  pessoas avisam.
- **Membros:** num grupo, **Membros** lista as pessoas dele e mostra quem é **dono**, **admin** ou **moderador**, como
  dizem os níveis de poder delas. Onde o seu nível permite, você renomeia o grupo, define o **Assunto** dele, **Tornar
  admin** ou **Remover como admin**, **Remover** alguém (as mensagens do grupo deixam de chegar a ela) ou **Banir** (ela
  não pode entrar de novo até um admin deixar).
- **Criptografia:** as mensagens são criptografadas de ponta a ponta com a criptografia do próprio Matrix (Olm e
  Megolm, pelo vodozemac). Uma conversa sem criptografia avisa. Numa sala criptografada, uma mensagem que chegou sem criptografia é marcada **Sem criptografia**, e uma alteração que chegou sem criptografia não reescreve nada que chegou criptografado.
- **Não anônimo:** o servidor Matrix vê sua conta, quem fala com quem e quando, e, sem Tor, de onde. Numa conversa com
  pessoas de outros servidores, esses servidores também veem.
- **Pelo Tor:** no Android, o Matrix segue a escolha deste espaço em **Configurações** → **Servidor e redes** → **Tor**.
  Com **Mensagens**, tudo, as fotos também, passa pelo Tor assim que o Tor está pronto, e direto enquanto o Tor inicia
  ou quando falha; com **Tudo**, só pelo Tor; com **Nada**, direto. A tela do Matrix diz por onde vai agora.
- **Mensagens de antes:** uma mensagem enviada antes de o Erevos entrar, ou cuja chave ainda não chegou, aparece
  bloqueada. Aparece calma, com uma borda tracejada, como **Esta mensagem não abriu aqui**, e abre sozinha assim que a chave chega; **Por quê?** diz mais. **Pedir de novo** pede a chave aos seus outros dispositivos e aos de quem enviou; só se aceita a resposta do dispositivo de quem enviou ou de um dispositivo seu que você verificou.
- **Fotos e arquivos:** **Foto** e **Arquivo** os enviam, até 50 MB, criptografados no celular antes de irem ao
  servidor Matrix, que assim guarda só o que não consegue ler. Uma foto recebida só é baixada ao tocar em
  **Mostrar foto**; **Salvar** guarda qualquer arquivo no celular.
  Toque numa foto mostrada para vê-la na tela inteira, como na conversa de um contato: dois dedos ou um toque duplo a
  ampliam, ela gira com o celular, e **Salvar** a guarda (veja Fotos e arquivos, em [Conversar por um servidor](#relay)).
- **Figurinhas:** uma figurinha que o Element, o FluffyChat ou o Element X enviam aparece na conversa; **Mostrar
  figurinha** a busca pelo seu servidor Matrix. **Figurinha** envia as suas próprias figurinhas feitas de fotos
  (**Minhas**) como imagens, criptografadas onde a conversa é. Os conjuntos embutidos também estão lá: cada figurinha
  vai como a imagem dela, feita no seu aparelho, com as palavras dela para os apps que só mostram essas.
- **Reações, respostas, alterações e apagar:** segure uma mensagem para abrir o menu dela: escolha uma reação no alto,
  **Responder** para respondê-la, **Copiar** para as palavras dela, e numa mensagem sua **Editar** ou **Apagar**. Uma
  resposta mostra a mensagem a que responde acima das palavras dela, e um toque nisso vai até a mensagem. As reações
  aparecem abaixo de uma mensagem; toque numa para reagir igual, ou toque na sua para retirá-la. Elas não são
  criptografadas, como o Element as envia, nem numa conversa criptografada: o servidor do Matrix vê qual mensagem
  recebeu qual reação, e de quem. Só você pode alterar as suas próprias mensagens, e uma alterada diz **Editada**.
  **Apagar** retira uma mensagem sua para todos na conversa, depois que você confirma; não dá para desfazer, e a
  conversa mantém uma linha dizendo que ela foi apagada.
- **Várias mensagens:** **Selecionar**, no menu de uma mensagem, a escolhe, e um toque acrescenta outras; depois
  **Copiar**, **Encaminhar** ou **Apagar**. **Apagar** as retira para todos na conversa, depois que você confirma: as
  suas e, onde o seu nível permite, as de outros. Não dá para desfazer.
- **Este celular ou todos:** **Apagar**, para uma mensagem ou várias, pergunta antes: **Este celular** as apaga só
  aqui, e elas ficam ocultas se chegarem de novo; **Para todos** as retira como dito acima, oferecido só quando cada
  uma pode ser retirada.
- **Digitando:** quem está escrevendo agora no chat, como o servidor Matrix diz, aparece embaixo com **digitando…**. O
  Erevos só diz isso de você se você ativar **Avisar quando estou escrevendo** na tela do Matrix; no início fica
  desligado, pois passa pelo servidor Matrix sem criptografia, então o servidor fica sabendo cada vez que você
  escreve.
- **Online:** numa conversa com uma pessoa, embaixo do nome dela aparece **Online**, **Ausente** ou **Não incomodar**,
  com as palavras que ela pôs, ou quando esteve online pela última vez, como o servidor Matrix dela diz, e a foto dela
  na lista de conversas tem um ponto verde enquanto está online. Alguns servidores não dizem isso. O Erevos só diz
  isso de você se você ativar **Avisar quando estou online** na tela do Matrix; no início fica desligado, pois passa
  pelo servidor Matrix sem criptografia.
- **Marcas:** as suas mensagens mostram **✓** quando o servidor Matrix as recebeu e **✓✓✓** quando todos os outros
  membros da conversa as leram, como o app Matrix de cada um avisa o servidor dele (confirmações de leitura). O Matrix
  não tem marca para uma mensagem que chegou a um celular, então não existe **✓✓**. Segure uma mensagem sua e escolha
  **Quem leu** para ver quem a leu e quando, e quem não leu (os primeiros 100). Um app Matrix pode ser configurado
  para não enviar confirmações de leitura: o membro dele aparece então como quem não leu.
- **Fotos de perfil:** uma sala do Matrix, ou a pessoa numa conversa com uma pessoa, mostra a foto na lista de
  conversas, e o mesmo vale para um contato do XMPP. **Escolher uma foto**, na tela do Matrix, põe a sua para seus
  contatos; **Remover** a tira. As fotos não são criptografadas em nenhum app Matrix ou XMPP: o servidor as vê, e seus
  contatos veem a sua.
- **Mensagens anteriores:** uma conversa com mais histórico no servidor do Matrix mostra **Carregar mensagens
  anteriores** no alto; cada toque traz mais, e a conversa fica onde você estava lendo. Uma mensagem cuja chave ainda
  não chegou aparece bloqueada.
- **Mensagens de voz:** toque e segure o microfone abaixo do campo de mensagem para gravar, e solte para enviar; deslize
  para a esquerda antes de soltar para descartar a gravação. Um minuto é o máximo, e um toque de menos de um segundo não
  envia nada. Com o TalkBack, toque nele uma vez para começar e de novo para enviar. Numa conversa criptografada ela é
  criptografada como uma foto, e o Element e outros apps Matrix a tocam como mensagem de voz. Uma que chega toca com
  **Reproduzir**, e só é buscada quando você a reproduz. A forma de onda vai com ela, como o Element a desenha, e uma
  que chega com forma de onda a mostra abaixo de **Reproduzir**, colorida enquanto toca.
- **Verificar por emoji:** numa conversa com uma pessoa, **Verificar por emoji** mostra aos dois sete imagens; se
  forem iguais, na mesma ordem, toquem em **São iguais** nos dois celulares. Assim ninguém pode ficar no meio sem ser
  notado, e a conversa diz **Verificado por emoji**. **Verificar este dispositivo com outro seu**, na tela do Matrix,
  faz o mesmo com o seu próprio Element, para que ele confie no dispositivo do Erevos. O Element também pode começar
  qualquer uma das duas.
- **Verificar por código QR:** quando os dois lados aceitaram uma verificação, e os dois apps conseguem, o cartão
  mostra um código e **Fotografar o código deles**. Deixe o outro app fotografar o código mostrado aqui (no Element:
  **Escanear**) e responda **Sim, diz** quando ele disser que a verificação deu certo; ou fotografe o código que o app
  deles mostra. **Comparar emoji em vez disso** vai pelo outro caminho. O código tem as chaves das duas contas (ou
  dispositivos) e um segredo de uso único, então um código de alguém no meio não confere. Nada é considerado confiável
  até os dois lados dizerem que terminaram.
- **Chave de segurança:** em **Chave de segurança**, na tela do Matrix, digite a chave (ou frase) de segurança que o
  Element criou: as mensagens anteriores abrem a partir do backup de chaves da conta, as chaves novas vão para ele, e
  seus outros dispositivos confiam neste. Uma conta sem ela pode **Criar uma chave de segurança** aqui; anote-a,
  porque o Erevos não a guarda.
- **Chamadas:** os dois blocos no topo da conversa ligam por voz ou com vídeo, com o Element Call, o app de chamadas
  do Element e do Element X, que o Erevos leva dentro dele e mostra por cima do app, numa janela própria: no Android,
  no app web e num computador (Windows, macOS e Linux). A seta de voltar dele, ou a tecla Esc, deixa a janela pequena,
  num canto por cima do Erevos, para você continuar usando o Erevos durante a chamada; um toque na janela pequena a traz
  de volta ao tamanho cheio. Até a chamada começar, um botão **Fechar** embaixo dela a encerra, caso ela nunca comece.
  As chamadas para você tocam aqui como as do próprio Erevos, enquanto este espaço está aberto: **Atender** abre o
  Element Call na chamada, **Recusar** avisa quem liga. Som e imagem são criptografados de ponta a ponta, com chaves
  que só quem está na chamada tem, e passam pelo servidor de mídia (LiveKit) que o seu servidor Matrix indica, que vê o
  endereço deste dispositivo; um servidor Matrix sem um não consegue ligar. O que o Element Call diz ao servidor Matrix
  passa pelo Erevos, e pelo Tor como o resto do Matrix, mas a chamada em si nunca passa pelo Tor. O Element Call não
  chega a nenhum rastreador. As chamadas Matrix mais antigas entre duas pessoas, como o FluffyChat faz, tocam aqui também (veja **Chamada antiga**).
  Enquanto uma chamada Matrix está em andamento ou tocando, outra chamada, do próprio Erevos ou no XMPP, não toca e
  aparece como perdida, e vice-versa. No Android, Voltar ou sair do Erevos deixa a janela da chamada pequena sobre
  outros apps (picture in picture). O Sailfish OS não tem chamadas Matrix.
- **No app web e num computador:** o navegador ou o computador pede uma só vez a câmera e o microfone; num computador,
  só a janela da chamada pode usar a câmera. Para onde vai o som e qual microfone é usado, quem decide é o computador ou
  o navegador. No app web, o Element Call vem de um segundo endereço só dele, erevos-call.lphl.nekten.eu, e num
  computador de uma parte separada do app, de modo que não consegue ler nada do Erevos: nem as chaves dele, nem as
  conversas. O app web confere os arquivos do Element Call com a mesma versão assinada do próprio app antes de
  executá-lo; por isso a primeira chamada no app web demora um pouco mais, enquanto ele busca e confere o Element Call.
  **Por quê:** o código do Element Call não é escrito pelo Erevos, então ele roda separado do Erevos, onde nunca chega
  perto das chaves e das conversas dele.
- **Notificações:** uma mensagem que chega mostra um aviso e conta no número do ícone do Erevos, como nas conversas do
  próprio Erevos, enquanto este espaço está aberto; num computador, enquanto o Erevos roda. No Android,
  **Notificações**, no fim de uma conversa, silencia ela ou dá a ela um som próprio; uma conversa silenciada não conta.
  **Aparência da conversa**, ao lado, dá à conversa uma aparência própria.
- **Opções da conversa:** o botão de controles deslizantes ao lado de onde você escreve, ou **⋯** no topo, abre todas
  numa lista arrumada, sempre à mão por longa que seja a conversa: **Notificações**, **Aparência da conversa**, o PIN,
  as capturas e as mensagens que desaparecem em **Esta conversa**, e depois pesquisa, mídia, um dia e exportar em
  **Encontrar**.
- **Enquanto este espaço está fechado:** no Android, **Avisar quando chega mensagem**, em **Enquanto este espaço está
  fechado** na tela do Matrix, deixa este espaço dizer “Nova mensagem” quando chega algo no Matrix enquanto outro
  espaço está aberto, como fazem as conversas dele com **Também enquanto outro espaço está aberto** em
  **Configurações** → **Notificações** → **Em segundo plano**, que também é preciso. Nunca diz o quê, de quem ou em
  qual conversa, e uma chamada não toca então: só a chave do espaço abre o que chegou. Para isso o servidor Matrix
  avisa o servidor próprio deste espaço de cada mensagem, sem nenhuma palavra dela, então o servidor Matrix fica sabendo o
  endereço desse servidor, e esse servidor quando chegam mensagens. Desligado até você ligar; precisa de um servidor atualizado para
  isso, que o servidor Matrix alcance.
- **Tópicos:** segure uma mensagem e escolha **Responder no tópico** para responder em um tópico. Um tópico abre em
  uma tela própria, e uma mensagem com respostas diz quantas são; toque nela para abrir o tópico. Aplicativos sem
  tópicos mostram as respostas como respostas simples.
- **Enquetes:** **Enquete**, em **+**, faz uma pergunta com várias opções. Toque em uma opção no balão para
  escolhê-la, e toque de novo para tirá-la; todos veem quem escolheu o quê. Quem fez uma enquete pode segurá-la e
  escolher **Encerrar enquete**: depois disso nenhum voto conta.
- **Localizações:** **Localização** envia onde você está, uma vez, como o Element faz; vai criptografada como a
  conversa e aparece com **Abrir no mapa** no Android.
- **Prévias de links:** com as **Prévias de links** ligadas, como nas conversas com seus contatos, o primeiro link de
  uma mensagem vai com uma prévia feita pelo seu celular, criptografada também em uma conversa criptografada. Pelo Tor só com o **Pelo Tor** ligado nas **Prévias de links**, e nunca em um lugar oculto.
- **Fixar e encaminhar:** **Fixar**, no menu de uma mensagem, a fixa no alto da sala para todos, se a sala deixar; uma
  barra sobre a conversa mostra a última mensagem fixada, e um toque vai até ela e depois mostra a seguinte.
  **Desafixar** a tira. **Encaminhar** envia uma cópia para outra conversa desta conta; a cópia não compartilha nada
  com a original. Uma conversa sem criptografia diz isso ao lado do nome, pois o servidor dela lê uma cópia enviada
  para lá.
- **Encontrar grupos:** **Encontrar um grupo**, na tela do Matrix, busca entre as salas públicas do seu servidor
  Matrix, ou de outro que você escrever, que então fica sabendo o que você procura. **Espaços** lista as salas dos
  espaços em que você está, para entrar. **Buscar mensagens** busca só entre as mensagens guardadas neste celular, e
  não pergunta a ninguém.
- **Favoritos:** segure uma conversa na lista para **Tornar favorito** (vai primeiro), **Baixa prioridade** (vai por
  último) e **Sair e esquecer**, que faz o servidor Matrix esquecê-la também, e seus outros aplicativos Matrix deixam
  de mostrá-la. Ficam guardados na sua conta, então seus outros aplicativos Matrix ordenam igual.
- **Uma conta nova:** na tela de entrada, **Criar uma conta nova** cria uma em um servidor Matrix que permita, a
  partir de um servidor, um nome e uma senha. Se o servidor pedir, o Erevos pede que você aceite os termos dele, dê um
  token de registro ou faça uma etapa na página própria do servidor, como um captcha, que abre no navegador, não pelo
  Tor. Um servidor que pede um e-mail cria contas só no site dele; crie uma lá e depois entre aqui.
- **Dispositivos:** **Dispositivos**, na tela do Matrix, lista os dispositivos da conta com a última vez em que cada
  um foi visto. **Renomear** dá um nome novo a um. **Desconectar os outros dispositivos** os tira da conta: perdem as
  chaves e não conseguem mais ler o que chega. O servidor Matrix pede primeiro a sua senha.
- **Chamadas antigas:** em uma conversa com uma pessoa, os ícones de chamada perguntam **Element Call** ou **Chamada
  antiga**. A chamada antiga funciona com o FluffyChat, o Nheko e o Element no computador, e toca aqui quando eles
  ligam. Os sinais dela vão como a conversa, criptografados em uma conversa criptografada, pelo seu servidor quando o
  espaço tem um, senão pelo servidor de chamadas do seu servidor Matrix; a chamada em si é criptografada (DTLS-SRTP).

**Por quê:** as conversas do próprio Erevos escondem quem fala com quem; um servidor Matrix não consegue. Por isso as
conversas Matrix ficam à parte e marcadas, para as pessoas que você só alcançaria pelo Matrix.

- **O que uma mensagem leva:** as marcas de como as palavras aparecem, como negrito e palavras ocultas, aparecem como
  numa conversa do Erevos (veja [Conversar por um servidor](#relay)) e vão com a mensagem, então o Element também as
  mostra. Do que outro app envia, só aparecem negrito, itálico, riscado, código e palavras ocultas: nada nele é
  executado, nenhuma imagem é buscada, e um link mostra para onde leva de verdade. Endereços web podem ser tocados, e
  o Erevos pergunta antes de abrir um. Ao lado de **Foto** e **Arquivo** ficam **Câmera**, **Vídeo**, **Cartão de
  contato** e **Qualidade da foto**: um cartão de contato vai como um arquivo .vcf que qualquer app abre, e um que
  chega aparece como cartão assim que você toca em **Mostrar**, com **Adicionar aos contatos**; um vídeo vai sem as
  partes que dizem onde foi filmado ou com qual celular. Uma mensagem que você encaminha fica marcada **Encaminhada**
  só no seu celular, então os outros nunca sabem de onde veio.
- **Fixadas, por último e com nome:** fixar uma sala a torna sua favorita no Matrix, então seus outros apps do Matrix
  também a mostram fixada, e as salas de prioridade baixa vêm por último. Na lista da tela inicial sua última mensagem
  mostra ✓✓✓ assim que todos na sala a leram. **Dar um nome aqui** (uma pessoa) ou **Nomear aqui** (um grupo), no pé
  da conversa, dá a uma sala um nome seu, só neste celular; ninguém fica sabendo.
- **Rascunhos:** o que você digita e não envia fica como rascunho da conversa, criptografado só neste celular. Ele
  volta quando você abre a conversa de novo, também depois que o Erevos fechou, e a lista da tela inicial o mostra na
  linha da conversa como **Rascunho**. Um tópico do Matrix não guarda rascunho próprio.
- **Enviar mais tarde:** segure **Enviar**, ou, com a mensagem digitada, toque em **+** e depois em **Enviar mais
  tarde**, e escolha uma hora (**Daqui a 1 hora**, **Hoje à noite 20:00**, **Amanhã 09:00** ou qualquer dia e hora) e
  toque em **Enviar mais tarde**. A mensagem espera neste celular, criptografada, tracejada depois das mensagens da
  conversa com sua hora, e sai deste celular nessa hora enquanto o Erevos está desbloqueado, no Android também em
  segundo plano; senão assim que for desbloqueado de novo. Só texto. Toque nela para enviá-la agora ou apagá-la. Nas
  conversas ocultas ela sai só enquanto elas estão abertas, a não ser que recebam também fechadas. Uma que um backup
  restaurado trouxe de volta, cuja hora veio antes da restauração, não sai sozinha: o celular de onde veio o backup
  pode já tê-la enviado.
- **Enviar de novo:** uma mensagem sua que mostra **Não enviada** tem **Enviar de novo** e **Apagar** no menu.
- **Lembrar-me:** o menu de uma mensagem tem **Lembrar-me**. Escolha uma hora: a mensagem, com o nome da conversa
  dela, vai para **Conversa comigo** e lembra você nessa hora. Precisa do **Erevos** ligado em [Módulos](#modules).
- **Mensagens temporárias:** **Mensagens temporárias**, em **Opções da conversa**, define um tempo para as mensagens
  novas, enviadas ou recebidas: 5 minutos, 1 hora, 1 dia ou 1 semana depois de cada uma ser enviada. Aí elas saem
  deste celular, e as suas também são retiradas para todos na conversa (os apps deles as mostram como apagadas), ou
  assim que o Erevos voltar a rodar. O que os outros enviaram fica com eles. **Mensagem temporária**, em **+**, faz
  isso só para a próxima mensagem. As mensagens que já estão na conversa ficam.
- **Bloquear:** **Bloquear**, numa conversa com uma pessoa, a coloca na lista de ignorados da sua conta: nada dela
  chega à sua conta do Matrix, em nenhum dos apps dela, e ela não fica sabendo. **Contatos bloqueados**, na tela do
  Matrix, os lista, com **Desbloquear**.

## XMPP {#xmpp}

Em **Configurações** → **Servidor e redes** → **XMPP**, um espaço pode entrar numa conta XMPP, para conversar com pessoas
que usam o Conversations, o Monal, o Gajim, o Dino ou outro app XMPP. O Erevos fala ele mesmo com o servidor XMPP, como
esses apps: nenhuma ponte fica no meio.

- **Entrar:** seu endereço XMPP, como name@example.org, e a senha dele. O Erevos acha o servidor pelo endereço;
  **Servidor** só é preciso se ele não achar (um nome, nome:porta ou um endereço wss://). O Erevos vira um novo
  dispositivo da conta. A sessão e as chaves do dispositivo ficam criptografadas neste espaço, e estão nos backups:
  depois de restaurar, a conta segue como um novo dispositivo. As conversas ocultas dele podem ter uma conta XMPP
  própria, veja [Conversas ocultas](#hidden).
- **Ninguém no meio:** no Android, quando o servidor pode, a entrada é amarrada à própria conexão por onde passa. Assim,
  quem se meteu no meio, mesmo com um certificado que parece certo, não pode passá-la como sua: o Erevos avisa e não
  entra. Depois que uma conta entrou assim uma vez, o Erevos não aceita menos do servidor dela. **Entrar mesmo assim**,
  na tela do XMPP, pergunta antes e é para um servidor que você sabe que não pode; **Verificar de novo** desfaz isso.
  Não muda o que o próprio servidor vê. A primeira vez é menos segura: num tipo de conexão mais antigo (TLS 1.2), quem
  estiver no meio pode fazer parecer que não dá para amarrar, e o Erevos não tem como saber por que não amarrou.
  Enquanto está conectado, a tela do XMPP diz se a conexão está amarrada. Por isso, entre pela primeira vez numa rede em
  que você confia.
- **Conversas:** **Nova conversa** adiciona o endereço aos seus contatos, pede à pessoa que deixe você ver quando ela
  está online, como fazem os outros apps XMPP, e abre a conversa. Quem pede para adicionar você aparece no topo da lista
  e na tela do XMPP, com **Aceitar** e **Recusar**. Os contatos que a conta já tem estão em **Contatos**.
- **Criptografia:** as mensagens são criptografadas com OMEMO, para cada um dos dispositivos da pessoa e para os outros
  dispositivos da sua conta, que leem junto: com OMEMO 2 para um dispositivo cujo app o tem, como o Kaidan, e com a
  versão 0.3, a que o Conversations, o Monal, o Gajim e o Dino falam, para os outros. É código próprio do Erevos, sem
  auditoria, conferido com outras bibliotecas OMEMO. Se os apps deles não têm OMEMO, o Erevos avisa e só escreve quando
  você escolhe **Escrever sem criptografia** para aquela conversa; **Criptografar de novo** volta atrás.
- **As chaves deles:** no fim da conversa estão as impressões digitais dos dispositivos. Compare-as com o que o app
  deles mostra, por outro meio que não a conversa. Uma chave que mudou desde que foi vista pela primeira vez avisa. A
  chave deste dispositivo está na tela do XMPP, duas vezes: como os apps com OMEMO 0.3 a mostram e como o Kaidan a
  mostra. Um dispositivo tem uma só chave nos dois, escrita de duas maneiras.
- **Marcas:** uma marca ao enviar, duas quando o app deles recebeu, três quando leram, como nas conversas do próprio
  Erevos, para apps que enviam essas marcas.
- **Responder, editar, reagir, apagar:** segure uma mensagem para ver o menu dela: **Responder** a responde,
  **Editar** muda as palavras de uma sua, **Apagar** retira uma sua para todos na conversa, e os emojis reagem a ela;
  tocar em uma reação sob uma mensagem reage igual, ou retira a sua. Funcionam com apps que fazem o mesmo, como
  Conversations, Dino, Gajim, Monal e Kaidan; outros apps mostram uma resposta com uma citação do que ela responde, e
  uma edição como uma mensagem nova. As palavras de uma resposta e de uma edição são criptografadas como a conversa,
  mas a qual mensagem se refere uma resposta, edição, reação ou exclusão, e o emoji de uma reação, vão como esses apps
  os enviam, sem criptografia, então os servidores XMPP os veem. Em um grupo, uma mensagem pode ser respondida,
  receber uma reação ou ser apagada depois que o grupo a devolveu. Tocar na citação de uma resposta vai à mensagem que
  ela responde. **Encaminhar** envia uma ou várias mensagens para outra conversa XMPP. **Fixar só para mim** mantém uma
  mensagem no topo da conversa, só neste celular. **Selecionar** escolhe várias mensagens para copiar, encaminhar ou
  apagar; **Apagar** ali retira só as suas.
- **Este celular ou todos:** **Apagar**, para uma mensagem ou várias, pergunta antes: **Este celular** as apaga só
  aqui, e elas ficam ocultas se chegarem de novo; **Para todos** as retira como dito acima, oferecido só quando cada
  uma pode ser retirada.
- **Escrevendo:** quando o app da outra pessoa diz que ela está escrevendo, **digitando…** aparece sob a conversa. O
  Erevos só diz isso de você se você ativar **Avisar quando estou escrevendo** na tela do XMPP, e só para um contato
  que vê sua presença, nunca num grupo; no início fica desligado, pois passa pelo servidor XMPP sem criptografia,
  então o servidor fica sabendo cada vez que você escreve.
- **Online:** embaixo do nome de um contato aparece **Online**, **Ausente** ou **Não incomodar**, com as palavras que
  ele pôs, ou quando esteve online pela última vez, como os apps dele dizem, e a foto dele na lista de conversas tem
  um ponto verde enquanto está online; só de um contato que deixa você ver a presença dele. Como em todo app XMPP, os
  contatos que veem sua presença veem quando o Erevos está conectado; passa pelos servidores XMPP sem criptografia.
- **Fotos de perfil:** uma sala do Matrix, ou a pessoa numa conversa com uma pessoa, mostra a foto na lista de
  conversas, e o mesmo vale para um contato do XMPP. **Escolher uma foto**, na tela do XMPP, põe a sua para seus
  contatos; **Remover** a tira. As fotos não são criptografadas em nenhum app Matrix ou XMPP: o servidor as vê, e seus
  contatos veem a sua.
- **Bloquear:** **Bloquear**, no fim de um chat, impede que as mensagens, chamadas e pedidos dessa pessoa cheguem à
  sua conta XMPP, em qualquer um dos apps dela, como o servidor XMPP faz (XEP-0191); ela não é avisada.
  **Desbloquear** a deixa passar de novo. Quem foi bloqueado em outro app da conta também fica bloqueado aqui.
- **Mensagens de antes:** o que chegou enquanto o Erevos estava fechado é buscado no arquivo do servidor ao conectar,
  se o servidor guarda um. Uma mensagem enviada antes de este dispositivo entrar, ou que não era para ele, aparece
  bloqueada.
- **Quando a conexão cai:** se o servidor guarda a sessão por um tempo, como faz a maioria, o Erevos continua com ela
  assim que houver conexão de novo, sem buscar tudo outra vez. Uma mensagem só ganha sua marca quando o servidor diz que
  a tem; a que ele não recebeu sai de novo sozinha, e chega uma vez.
- **Fotos e arquivos:** **Foto** e **Arquivo**, em **+**, enviam um de até 50 MB, ou menos se o seu servidor XMPP
  aceitar menos, pelo envio de arquivos do servidor. Numa conversa criptografada ele é criptografado antes neste
  celular, com uma chave feita só para ele, e a chave vai na mensagem, criptografada com OMEMO, então o servidor
  guarda só o que não consegue ler; Conversations, Monal, Gajim e Dino o abrem. Numa conversa escrita sem criptografia
  o arquivo vai como está. Uma foto, um som ou um arquivo que chega só é baixado ao tocar em **Mostrar foto**,
  **Reproduzir** ou **Salvar**. No Android, os arquivos passam pelo Tor como a conversa. Toque numa foto mostrada para
  vê-la na tela inteira, como na conversa de um contato: dois dedos ou um toque duplo a ampliam, ela gira com o
  celular, e **Salvar** a guarda (veja Fotos e arquivos, em [Conversar por um servidor](#relay)).
- **Figurinhas:** **Figurinha** envia as suas próprias figurinhas feitas de fotos (**Minhas**) como fotos,
  criptografadas como a conversa; outros apps XMPP as mostram como fotos. Os conjuntos embutidos também estão lá: cada
  figurinha vai como a imagem dela, feita no seu aparelho. Um pacote de figurinhas que outro app envia (XEP-0449) não é
  baixado: ele mostra as suas palavras.
- **Mensagens de voz:** segure o microfone abaixo da caixa de mensagem para gravar, e solte para enviar, como numa
  conversa do Matrix. Vai como arquivo de som, criptografado como a conversa, do jeito que o Conversations envia. Uma
  mensagem de voz do Conversations ou de outro app XMPP (um arquivo .m4a ou .ogg) também aparece como mensagem de voz,
  com **Reproduzir** e a duração dela.
- **Grupos:** um **grupo privado** é só para os seus membros, e cada um vê quem são os outros. Cada mensagem nele é
  criptografada com OMEMO para os dispositivos de cada membro, como fazem os grupos privados do Conversations, então os
  servidores XMPP não conseguem lê-la; o que foi escrito antes de você entrar aparece bloqueado. Um **canal** é qualquer
  outro grupo: não é criptografado, então todos nele, e os servidores, podem ler, e a tela dele diz isso. Na tela do
  XMPP, **Novo grupo** cria um grupo privado no seu servidor XMPP a partir de um nome e dos contatos que você escolher, e
  **Entrar num grupo** entra em um pelo endereço, como nome@conference.example.org, com a senha dele se ele pedir. Sob um
  grupo privado, **Membros** lista as pessoas dele com as chaves delas, para comparar como numa conversa, e avisa de
  quem não tem chaves OMEMO e não consegue ler o que é criptografado; o administrador dele pode **Adicionar pessoas**. Um
  contato que convida você para um grupo aparece em **Convites para grupos**, com **Entrar** e **Recusar**; o convite de
  qualquer outra pessoa não é mostrado. Seus grupos acompanham os outros apps XMPP da sua conta pelos favoritos dela: um
  grupo em que você entra lá aparece aqui também, e **Sair do grupo** sai dele lá também. Um canal avisa só das
  mensagens que citam você. Num grupo, **dono** e **admin** aparecem ao lado dos membros que são, e a **Descrição** do
  grupo aparece abaixo do assunto dele. Quando o servidor do grupo dá a cada pessoa uma marca que continua sendo dela, o
  Erevos distingue as pessoas por ela e não pelo nome: **Não é quem tinha este nome antes** aparece quando outra pessoa
  pegou um nome, e **Antes se chamava Ana** quando alguém mudou o seu.
- **Gerenciar um grupo:** os admins de um grupo veem **Gerenciar o grupo** na tela dele. Eles definem o **Assunto**; o
  dono também pode **renomeá-lo**. Num grupo privado, cada membro tem **Remover** (as mensagens do grupo não chegam
  mais a essa pessoa, e um admin pode adicioná-la de novo) e **Banir** (ela não pode voltar até que um admin permita);
  o dono pode **Tornar admin** um membro ou **Remover como admin**. Num canal, **Gerenciar o grupo** lista quem está
  dentro, cada um com **Remover**. Admins não podem remover outros admins; só o dono. O dono também define a
  **Descrição** do grupo; alguns servidores não permitem uma, e o Erevos avisa.
- **Chamadas:** os dois blocos no topo da conversa ligam para a pessoa, por voz ou com vídeo, na mesma tela de chamada
  das chamadas do próprio Erevos, e as chamadas dela tocam aqui do mesmo jeito, enquanto este espaço está aberto; uma
  chamada de alguém que não está nos seus contatos aparece só como perdida. Funciona com apps que ligam como o
  Conversations (Jingle, com o toque do XEP-0353). A chamada em si é criptografada (DTLS-SRTP), mas a impressão digital
  da chave dela passa pelos servidores XMPP como está, sem criptografia de ponta a ponta, então esses servidores
  poderiam se colocar no meio. Ela passa pelo servidor de chamadas deste espaço quando há um, senão pelo servidor TURN do
  servidor XMPP, e só por ele, então a outra pessoa não fica sabendo seu endereço; sem nenhum dos dois, vai direto, e
  ela fica sabendo. Uma chamada nunca passa pelo Tor: o servidor de chamadas ou o servidor TURN vê o endereço deste
  celular.
  Numa chamada de voz, qualquer um dos dois pode ligar o vídeo: **Adicionar vídeo**, na tela da chamada, liga a sua
  câmera e pergunta primeiro à outra pessoa, que escolhe **Agora não** ou **Ativar vídeo**. O vídeo só começa se ela
  disser que sim, e um não deixa a chamada como estava. Funciona com apps que adicionam vídeo a uma chamada como o
  Conversations.
- **Chamadas de grupo:** num grupo privado em que você está, os dois blocos no topo iniciam uma chamada de voz ou de
  vídeo no grupo, e uma chamada iniciada em um dos seus grupos toca aqui, enquanto este espaço está aberto. Enquanto uma
  chamada acontece num grupo, um bloco no topo e uma linha sob o nome dele dizem isso, e tocar em qualquer um dos dois
  entra na chamada, até a última pessoa sair. Funciona com o Dino, que liga em grupos do mesmo jeito (MUJI): cada
  chamada tem uma sala própria no serviço de grupos, na qual só os membros do grupo podem entrar, e cada celular da
  chamada se conecta direto a cada um dos outros, como nas chamadas de grupo do próprio Erevos, pelo servidor de chamadas
  deste espaço ou pelo servidor TURN do servidor XMPP, no máximo oito pessoas. Como numa chamada com uma pessoa, a
  chamada é criptografada (DTLS-SRTP), mas as impressões digitais das suas chaves, e os convites, passam pelos
  servidores XMPP como estão, e o serviço de grupos vê quem está na chamada e quando. A conta XMPP própria das conversas
  ocultas liga nos grupos dela do mesmo jeito, enquanto as conversas ocultas estão abertas; enquanto estão fechadas, com
  **Receber quando fechadas** ativado, uma chamada que chega num dos grupos dela aparece como perdida.
- **Não anônimo:** o servidor XMPP vê sua conta, seus contatos, quem fala com quem e quando, e, sem Tor, de onde. O
  servidor da outra pessoa vê o mesmo das conversas dele com você.
- **Pelo Tor:** no Android, o XMPP segue a escolha deste espaço em **Configurações** → **Servidor e redes** → **Tor**: com
  **Mensagens**, passa pelo Tor assim que o Tor está pronto, e direto enquanto o Tor inicia ou quando falha; com
  **Tudo**, só pelo Tor; com **Nada**, direto. A tela do XMPP diz por onde vai agora. Onde o Erevos não pode abrir uma
  conexão própria (o app web, um computador), usa o WebSocket do servidor, direto, e um servidor sem ele não pode ser
  alcançado.
- **Notificações:** uma mensagem que chega mostra um aviso e conta no número do ícone do Erevos, como nas conversas do
  próprio Erevos, enquanto este espaço está aberto; num computador, enquanto o Erevos roda. No Android,
  **Notificações**, no fim de uma conversa, silencia ela ou dá a ela um som próprio; uma conversa silenciada não conta.
  **Aparência da conversa**, ao lado, dá à conversa uma aparência própria.
- **Opções da conversa:** o botão de controles deslizantes ao lado de onde você escreve, ou **⋯** no topo, abre todas
  numa lista arrumada, sempre à mão por longa que seja a conversa: **Notificações**, **Aparência da conversa**, o PIN,
  as capturas e as mensagens que desaparecem em **Esta conversa**, e depois pesquisa, mídia, um dia e exportar em
  **Encontrar**.
- **Enquanto este espaço está fechado:** no Android, **Avisar quando chega mensagem**, em **Enquanto este espaço está
  fechado** na tela do XMPP, deixa este espaço dizer “Nova mensagem” quando chega algo no XMPP enquanto outro espaço
  está aberto, como fazem as conversas dele com **Também enquanto outro espaço está aberto** em **Configurações** →
  **Notificações** → **Em segundo plano**, que também é preciso. Nunca diz o quê, de quem ou em qual conversa, e uma
  chamada não toca então: só a chave do espaço abre o que chegou. Para isso o servidor XMPP avisa o servidor próprio deste espaço
  de cada mensagem enquanto nenhum app da conta está ativo, então o servidor XMPP fica sabendo o nome desse servidor, e esse
  servidor quando chegam mensagens. Desligado até você ligar; precisa de um servidor atualizado para isso, que os servidores
  XMPP alcancem (quem o administra abre uma porta para eles), e de um servidor XMPP que envie avisos a apps inativos,
  como quase todos.
- **Uma conta nova:** na tela de entrada, **Criar uma conta nova** cria uma em um servidor XMPP que permita
  (XEP-0077), a partir de um endereço e uma senha. Um servidor que pede um captcha, ou cria contas só no site dele,
  avisa e dá a página dele se tiver; crie a conta lá e depois entre aqui.
- **Senha e exclusão:** **Conta**, na tela do XMPP, tem **Alterar a senha** e **Apagar a conta**, que apaga a conta do
  servidor de vez, depois de duas perguntas, a segunda pedindo o endereço. O Erevos esquece as chaves dela; talvez o
  endereço não possa ser criado de novo.
- **Encontrar grupos:** **Encontrar um grupo** tem **Grupos no seu servidor**, os que o servidor deixa qualquer um
  achar, e **Buscar grupos públicos**, que consulta o search.jabber.network: ele fica sabendo as palavras que você
  procura e vê o nome do seu servidor, e o seu servidor não. Um grupo público é um canal, sem criptografia.
- **Localizações:** **Localização** envia onde você está como um link geo:, como o Conversations faz, criptografado
  como a conversa; uma que chega assim aparece como localização, com **Abrir no mapa** no Android.
- **Prévias de links:** em uma conversa escrita sem criptografia, com as **Prévias de links** ligadas, o primeiro link
  vai com a prévia dele (XEP-0511), e uma que chega assim aparece sob as palavras. Uma conversa criptografada não
  envia nenhuma, pois diria aos servidores o que é o link.

**Por quê:** as conversas do próprio Erevos escondem quem fala com quem; um servidor XMPP não consegue. Por isso as
conversas XMPP ficam à parte e marcadas, para as pessoas que você só alcançaria pelo XMPP.

- **O que uma mensagem leva:** as marcas de como as palavras aparecem e endereços web para tocar, como numa conversa
  do Matrix, com **Câmera**, **Vídeo**, **Cartão de contato** e **Qualidade da foto** (veja [Matrix](#matrix)). Num
  grupo, digitar @ mostra seus membros, e um toque escreve o nome desse membro no grupo, como faz o Conversations.
- **Um nome seu:** **Dar um nome aqui**, no pé da conversa de um contato, guarda um nome seu para ele nos seus
  contatos do seu servidor XMPP, então seus outros apps de XMPP também o mostram. Ele não fica sabendo. Deixe vazio
  para mostrar o endereço dele de novo.
- **Rascunhos:** o que você digita e não envia fica como rascunho da conversa, criptografado só neste celular. Ele
  volta quando você abre a conversa de novo, também depois que o Erevos fechou, e a lista da tela inicial o mostra na
  linha da conversa como **Rascunho**.
- **Enviar mais tarde:** segure **Enviar**, ou, com a mensagem digitada, toque em **+** e depois em **Enviar mais
  tarde**, e escolha uma hora (**Daqui a 1 hora**, **Hoje à noite 20:00**, **Amanhã 09:00** ou qualquer dia e hora) e
  toque em **Enviar mais tarde**. A mensagem espera neste celular, criptografada, tracejada depois das mensagens da
  conversa com sua hora, e sai deste celular nessa hora enquanto o Erevos está desbloqueado, no Android também em
  segundo plano; senão assim que for desbloqueado de novo. Só texto. Toque nela para enviá-la agora ou apagá-la. Nas
  conversas ocultas ela sai só enquanto elas estão abertas, a não ser que recebam também fechadas. Uma que um backup
  restaurado trouxe de volta, cuja hora veio antes da restauração, não sai sozinha: o celular de onde veio o backup
  pode já tê-la enviado.
- **Enviar de novo:** uma mensagem sua que mostra **Não enviada** tem **Enviar de novo** e **Apagar** no menu.
- **Lembrar-me:** o menu de uma mensagem tem **Lembrar-me**. Escolha uma hora: a mensagem, com o nome da conversa
  dela, vai para **Conversa comigo** e lembra você nessa hora. Precisa do **Erevos** ligado em [Módulos](#modules).
- **Mensagens temporárias:** **Mensagens temporárias**, em **Opções da conversa**, apaga deste celular as mensagens
  novas esse tempo depois de enviadas, e **Mensagem temporária**, em **+**, faz isso só para a próxima mensagem. O
  outro lado as guarda: o XMPP não tem como apagá-las lá. As mensagens que já estão aqui ficam.
- **Aparecer offline:** no pé de uma conversa com uma pessoa, **Aparecer offline** mostra você offline para ela, seja
  o que for que sua conta mostre aos outros, e não diz nada a ela do que você lê ou digita, nem que as mensagens dela
  chegaram. Um grupo em comum ainda mostra você. Vale só para a conexão deste celular.
- **Conferir pessoalmente:** abaixo de **As chaves deles**, **Conferir pessoalmente** mostra um código do seu endereço
  e das suas chaves, como o Conversations faz. Fotografe o deles ali: cada aparelho deles cuja chave confere é marcado
  como conferido. Uma chave diferente não marca nada e avisa: alguém pode estar no meio, ou eles trocaram de app. Nada
  é enviado.
- **Contatos bloqueados:** a tela do XMPP lista quem a conta bloqueia, com **Desbloquear**.

## Conversas com outros apps Nostr {#nostr-chats}

Em **Configurações** → **Servidor e redes** → **Conversas Nostr**, um espaço pode ter uma chave Nostr própria, para
conversar a dois ou em grupo com pessoas que usam Damus, Amethyst, Primal, 0xchat ou outro app Nostr que envia mensagens
privadas como o NIP-17 pede. Não é o [Pelo Nostr](#nostr), que leva as conversas do próprio Erevos.

- **A chave:** **Criar uma chave Nostr** cria uma para este espaço; **Ou trazer uma chave de outro app Nostr** pega o
  nsec de uma chave que você já tem, e lê o que os servidores dela ainda guardam. A chave e as conversas dela ficam
  guardadas criptografadas neste espaço, e estão nos backups: depois de restaurar, voltam como estavam. As conversas
  ocultas dele podem ter uma chave Nostr própria, veja [Conversas ocultas](#hidden). **Mostrar a chave secreta (nsec)**
  a mostra, para anotar ou levar para outro app: quem a tiver lê estas conversas e escreve como você.
- **Sua chave Nostr:** dê o npub dela às pessoas que devem escrever para você, com **Copiar** ou **Mostrar o código
  QR**. **Seu nome**, se você der um, é público: outros apps Nostr o mostram no lugar do seu npub. Lá só o nome muda: uma foto ou
  palavras que outro app da sua chave pôs no seu perfil continuam.
- **Conversas:** **Nova conversa** recebe o npub da pessoa (ou nprofile), do perfil dela no app dela, ou um nome como
  nome@example.org (NIP-05). **Mostrar as pessoas que você segue**, logo abaixo, lista as pessoas que a sua chave Nostr
  segue (a lista pública dela, procurada também em servidores que reúnem essas listas e nos servidores onde a sua chave
  escreve), com os nomes: toque numa para escrever para ela. Quando não encontra ninguém, diz por quê, de quem procurou
  a lista e como cada servidor respondeu. Nada é carregado até você tocar nesse botão, nem fotos de perfil. As conversas
  também ficam na lista da tela inicial, cada uma marcada **Nostr**; o botão **Nostr** mostra só elas, e ali **Adicionar um contato** abre esta tela. **Dar um nome aqui** dá a uma conversa um nome que só você vê.
- **Grupos:** **Novo grupo** cria um com duas ou mais das pessoas com quem você conversa, vinte no máximo, com um nome
  se quiser. Grupos Nostr não têm administradores: um grupo são as pessoas que suas mensagens nomeiam, cada mensagem vai
  para cada uma, criptografada para cada uma, e ninguém pode ser adicionado ou removido depois; um grupo com outras
  pessoas é um grupo novo. **Dê um nome ao grupo** muda o nome dele para todos, com sua próxima mensagem. Uma mensagem
  que outro app manda para você e para outros também aparece como grupo, cada mensagem com quem a escreveu.
- **Fotos e arquivos:** **Foto** e **Arquivo**, em **+**, enviam um de até 20 MB. Ele é criptografado neste telefone
  com uma chave feita só para ele (AES-GCM, como o NIP-17 pede) e colocado num servidor de arquivos Blossom, que
  guarda só o que não consegue ler; a chave dele vai na mensagem, criptografada como as mensagens, e o envio é
  assinado por uma chave feita só para isso, então o servidor não sabe de quem é. No Android, os arquivos vão pelo Tor
  como estas conversas. **Servidores de arquivos** diz para onde vão, para o primeiro que aceitar um:
  blossom.primal.net, blossom.band e nostr.download, se você não os mudar. Uma foto ou um arquivo que chega só é
  buscado quando você toca em **Mostrar foto** ou **Salvar**, e só abre se for o que foi enviado.
  Toque numa foto mostrada para vê-la na tela inteira, como na conversa de um contato: dois dedos ou um toque duplo a
  ampliam, ela gira com o celular, e **Salvar** a guarda (veja Fotos e arquivos, em [Conversar por um servidor](#relay)).
- **Reações:** segure uma mensagem para abrir o menu dela e reagir com 👍, ❤️, 😂, 😮, 😢 ou 🙏, ou com uma das outras atrás
  de **+**; embaixo aparecem as reações, a última de cada pessoa, como outros apps Nostr as enviam (NIP-25). Toque numa
  reação abaixo de uma mensagem para acrescentar a mesma, ou na sua para retirá-la; os apps dos outros são solicitados a
  removê-la.
- **Respostas:** **Responder**, no menu de uma mensagem que você segura, a responde. A mensagem aparece acima do campo
  de mensagem, com um ✕ para soltá-la, e depois acima da sua resposta na conversa, onde um toque vai até ela. Outros
  apps Nostr também a mostram como resposta (o NIP-17 a marca como resposta). Uma foto, um arquivo ou uma mensagem de
  voz enviada enquanto ela aparece também a responde. **Copiar**, no mesmo menu, leva as palavras de uma mensagem.
- **Mensagens de voz:** toque e segure o microfone abaixo do campo de mensagem para gravar, e solte para enviar; deslize
  para a esquerda antes de soltar para descartar a gravação. Um minuto é o máximo, e um toque de menos de um segundo não
  envia nada. Ela vai como um arquivo: criptografada neste celular e colocada num servidor de arquivos, com a duração
  dela na mensagem; se outro app a toca como mensagem de voz ou como arquivo de som, isso é com esse app. Uma que chega
  com a duração toca com **Reproduzir**, e só é buscada quando você a reproduz.
- **Fixar só para mim:** mantém uma mensagem no topo da conversa, só neste celular; mais ninguém a vê.
- **Selecionar:** escolhe várias mensagens para **Copiar**, **Encaminhar** para outra conversa do Nostr (fotos e
  arquivos são enviados de novo) ou **Apagar**. Apagar as tira deste celular e pede aos apps dos outros que apaguem
  também as suas: os apps deles podem fazê-lo ou não.
- **Este celular ou todos:** **Apagar** pergunta antes: **Este celular** as apaga só aqui, e elas ficam ocultas se
  chegarem de novo; **Para todos** também pede aos apps dos outros que apaguem as suas (NIP-09), o que eles podem
  fazer ou não.
- **Figurinhas:** **Figurinha** envia as suas próprias figurinhas feitas de fotos (**Minhas**) como fotos,
  criptografadas: outros apps do Nostr as mostram como fotos. Os conjuntos embutidos também estão lá: cada figurinha vai
  como a imagem dela, feita no seu aparelho.
- **Criptografia:** cada mensagem é criptografada para a outra pessoa e assinada por você, e depois embrulhada de novo
  por uma chave criada só para aquela mensagem, com a hora atrasada em até dois dias (NIP-17, com NIP-44 e NIP-59). Os
  servidores veem para quem ela é, não quem a escreveu, quando nem o que diz. Uma cópia vai para os seus servidores, para que
  seus outros apps Nostr com esta chave leiam também. É código próprio do Erevos, não auditado, conferido com o exemplo
  do próprio NIP-17 e com o nostr-tools.
- **Onde chegam suas mensagens:** os servidores para onde outros apps mandam suas mensagens: relay.damus.io, nos.lol e
  relay.primal.net se você não os mudar, no máximo três. O Erevos os informa a outros apps (uma lista kind 10050) quando
  mudam e uma vez por semana. Ele envia para os servidores que o app da outra pessoa indica; um app que não indica nenhum
  ainda não pode receber mensagem, e o Erevos avisa. Uma chave trazida de outro app lê onde esse app indicou que chegam
  suas mensagens (a lista kind 10050 dele), a menos que você as tenha mudado aqui, e informa essa lista de novo, para
  que os dois apps recebam as mesmas mensagens; ela lê esses servidores desde o começo deles, e busca uma vez o que os
  servidores indicados em listas anteriores da chave ainda guardam.
- **Mensagens privadas antigas:** muitos apps ainda mandam e guardam mensagens privadas do jeito antigo (NIP-04, kind
  4); o Damus e o Primal as mostraram por anos. O Erevos também as lê, passadas e novas, e as mostra nas mesmas
  conversas: nos servidores onde chegam suas mensagens e em até mais quatro, os que o outro app da sua chave lê (a lista
  kind 10002 dele, para uma chave trazida de outro app) e relay.damus.io, nos.lol e relay.primal.net. Essas mensagens
  também são criptografadas, mas os servidores veem quem escreveu para quem e quando. O próprio Erevos manda só do jeito do
  NIP-17.
- **Publicações públicas:** numa conversa com uma pessoa, **Publicações públicas** mostra o que ela publica para todos
  (kind 1) e as publicações de outras pessoas que ela compartilhou de novo, das mais recentes às mais antigas, de trinta
  em trinta, com **Publicações mais antigas** para ver mais. É somente leitura: daqui não dá para responder, reagir nem
  publicar nada. Isso é buscado quando a tela abre, nos servidores usados para buscas e naqueles em que, segundo a lista de
  servidores dela (NIP-65), ela escreve, como diz a escolha do Tor deste espaço, e nada disso é guardado. Nenhuma imagem ou
  link é aberto: eles aparecem como endereços, que podem ser copiados. Uma publicação com aviso de conteúdo mostra as
  palavras dela depois de um toque em **Mostrar**. Uma conta que só publica para todos, como a de um projeto, não manda
  mensagens privadas: a conversa dela fica vazia, e as publicações dela estão aqui.
- **O feed público:** na tela inicial, o botão **Público** mostra um só feed com o que as pessoas que a sua chave Nostr
  segue publicam para todos, e o que compartilharam de novo, e com as mensagens das salas Matrix públicas em que você
  está (salas em que qualquer pessoa pode entrar), das mais recentes às mais antigas, como no Amethyst: o rosto de quem
  escreveu, com um pequeno **N** ou **M**, o nome, quando, as palavras, as fotos dentro da publicação (uma na largura
  toda, de duas a quatro numa grade) e, para o primeiro link, um cartão com imagem, site, título e uma linha. No Matrix,
  a linha sob o nome diz a sala e o seu servidor: toque nela para abrir a sala. Vêm mais ao chegar ao fim, ou com
  **Publicações mais antigas**; puxe a lista para baixo para as mais recentes (num navegador, **Procurar de novo**).
  Seguir pessoas continua a se fazer em outro app Nostr com a mesma chave. Sua lista de quem você segue, onde elas
  escrevem (suas listas NIP-65) e suas publicações são buscadas só enquanto o feed aparece, nos servidores das buscas, nos
  que reúnem listas e nos que elas escrevem, como diz a escolha de Tor do espaço; os nomes só para as publicações que
  aparecem. Nada é guardado.
  **Fotos**, acima do feed, é a escolha que importa para a privacidade. Uma foto ou um cartão de link vem do servidor
  onde quem escreveu a publicação a colocou, e esse servidor vê o endereço de onde ela foi buscada, pelo Tor o de uma
  saída do Tor, e que alguém a abriu. **Sempre** as mostra na hora, pelo Tor quando o Tor está ligado neste espaço;
  **Só por Tor** as mostra só quando o Tor está ligado, e senão com um toque; **Com um toque** não busca nenhuma antes
  de você tocá-la. **Prévias de links** liga ou desliga os cartões. Nada é buscado enquanto o feed não aparece, uma foto
  é mantida só enquanto a sua publicação aparece, e nenhuma é guardada; a que não vem mostra **Mostrar a foto** para
  tentar de novo. Só endereços na internet são buscados, nunca um deste telefone ou da sua rede doméstica.
  Sob uma publicação Nostr: **Responder** escreve uma resposta, **Compartilhar de novo** a mostra aos seus seguidores
  (pergunta antes), o coração a curte, e a seta compartilha um link para ela. Seus três pontos: **Copiar texto**, as
  **Publicações públicas** de quem a escreveu, **Enviar mensagem**, e **Revogar** para uma publicação sua. Toque numa
  publicação para abri-la com quantos a curtiram e a compartilharam de novo, e as respostas a ela. **Nova publicação**,
  a caneta, escreve uma publicação pública, com até quatro fotos. As respostas, os compartilhamentos, as curtidas e as
  publicações são públicos e assinados com a chave Nostr do espaço: qualquer pessoa pode lê-los, e eles mostram que são
  seus; uma foto que você adiciona é posta sem criptografia no servidor de arquivos do espaço, como deve ser numa
  publicação pública. Sob uma mensagem Matrix: **Responder**, **Reagir** (uma escolha de seis) e compartilhar (um link
  matrix.to), e nos seus três pontos **Copiar texto** e **Abrir a sala**. É sempre a chave e a conta deste espaço, nunca
  as próprias das conversas ocultas.
- **Enquetes:** no feed público uma enquete aparece com as suas respostas, para **Votar** e, enquanto está aberta, com
  **Resultados**. **Nova publicação** e depois **Enquete** cria uma: até 10 respostas, uma ou mais para escolher, aberta
  por 1, 3 ou 7 dias. Os votos são públicos: qualquer um pode ver o que você escolheu. Uma reação sua abaixo de uma
  publicação se retira tocando nela de novo.
- **Emojis personalizados:** no feed público, os emojis que outros apps criam são carregados como as fotos das
  publicações, como **Fotos** e o Tor dizem acima. Nas conversas privadas aparecem como :nome: e nunca são carregados.
- **Marcas:** um ✓ assim que um dos servidores da pessoa aceitou a mensagem. O NIP-17 não devolve nada: nem quando o app
  dela a tem, nem quando ela lê. Ler uma conversa aqui não avisa ninguém.
- **Não anônimo:** sua chave é a mesma para todos com quem você fala, e qualquer um que tenha um npub pode escrever para
  ele. Os servidores onde chegam suas mensagens veem sua chave lê-las e, sem Tor, de onde. Só a conexão que lê os seus servidores
  diz a eles quem lê, quando um servidor pede (NIP-42); enviar e procurar pessoas, nunca.
- **Pelo Tor:** no Android, as conversas Nostr seguem a escolha deste espaço em **Configurações** → **Servidor e redes** →
  **Tor**: com **Mensagens**, passam pelo Tor assim que o Tor está pronto, e direto enquanto o Tor inicia ou quando
  falha; com **Tudo**, só pelo Tor; com **Nada**, direto. A tela diz por onde vão agora. No app web e num computador, vão
  direto.
- **Notificações:** uma mensagem que chega mostra um aviso e conta no número do ícone do Erevos, como nas conversas do
  próprio Erevos, enquanto este espaço está aberto; num computador, enquanto o Erevos roda. No Android,
  **Notificações**, no fim de uma conversa, silencia ela ou dá a ela um som próprio; uma conversa silenciada não conta.
  **Aparência da conversa**, ao lado, dá à conversa uma aparência própria.
- **Opções da conversa:** o botão de controles deslizantes ao lado de onde você escreve, ou **⋯** no topo, abre todas
  numa lista arrumada, sempre à mão por longa que seja a conversa: **Notificações**, **Aparência da conversa**, o PIN,
  as capturas e as mensagens que desaparecem em **Esta conversa**, e depois pesquisa, mídia, um dia e exportar em
  **Encontrar**.
- **Ainda não:** arquivos que outro app criptografa de outro jeito (aparecem como um arquivo que o Erevos não abre).

**Por quê:** muita gente está no Nostr e vai continuar lá. Assim você escreve para elas pelo Erevos, à parte e marcado,
porque uma chave Nostr é a mesma para todos com quem você fala, enquanto as conversas do próprio Erevos escondem quem
fala com quem.

- **O que uma mensagem leva:** como numa conversa do Matrix (veja [Matrix](#matrix)), e **Localização**, que envia
  onde você está como um endereço geo: e um link de mapa que qualquer app do Nostr pode mostrar; um lugar enviado
  assim aparece como um lugar. Num grupo, digitar @ mostra seus membros, nomeados de modo que qualquer app do Nostr
  saiba quem é. Uma mensagem que você encaminha fica marcada **Encaminhada** só no seu celular.
- **Rascunhos:** o que você digita e não envia fica como rascunho da conversa, criptografado só neste celular. Ele
  volta quando você abre a conversa de novo, também depois que o Erevos fechou, e a lista da tela inicial o mostra na
  linha da conversa como **Rascunho**.
- **Enviar mais tarde:** segure **Enviar**, ou, com a mensagem digitada, toque em **+** e depois em **Enviar mais
  tarde**, e escolha uma hora (**Daqui a 1 hora**, **Hoje à noite 20:00**, **Amanhã 09:00** ou qualquer dia e hora) e
  toque em **Enviar mais tarde**. A mensagem espera neste celular, criptografada, tracejada depois das mensagens da
  conversa com sua hora, e sai deste celular nessa hora enquanto o Erevos está desbloqueado, no Android também em
  segundo plano; senão assim que for desbloqueado de novo. Só texto. Toque nela para enviá-la agora ou apagá-la. Nas
  conversas ocultas ela sai só enquanto elas estão abertas, a não ser que recebam também fechadas. Uma que um backup
  restaurado trouxe de volta, cuja hora veio antes da restauração, não sai sozinha: o celular de onde veio o backup
  pode já tê-la enviado.
- **Lembrar-me:** o menu de uma mensagem tem **Lembrar-me**. Escolha uma hora: a mensagem, com o nome da conversa
  dela, vai para **Conversa comigo** e lembra você nessa hora. Precisa do **Erevos** ligado em [Módulos](#modules).
- **Mensagens temporárias:** **Mensagens temporárias**, em **Opções da conversa**, apaga deste celular as mensagens
  novas, enviadas ou recebidas, esse tempo depois de enviadas. As suas levam esse tempo (NIP-40), então o app deles e
  os servidores que o respeitam as apagam nessa hora; os que não respeitam as guardam. **Mensagem temporária**, em **+**,
  faz isso só para a próxima mensagem. Uma mensagem que chega com seu próprio tempo sai nessa hora.
- **Bloquear:** **Bloquear**, no pé de uma conversa, descarta neste celular o que essa chave envia, sem ler; não volta
  se você desbloquear. Ela não fica sabendo: o Nostr não pode impedir ninguém de escrever para você. **Contatos
  bloqueados**, na tela de conversas do Nostr, os lista, com **Desbloquear**.
- **Conferir pessoalmente:** numa conversa com uma pessoa, **Conferir pessoalmente** mostra o código da sua chave.
  Fotografe o código que o app deles mostra (nostr:npub…): a conversa é marcada como conferida quando é a chave desta
  conversa. Nada é enviado.

## SMS {#sms}

No Android, o Erevos pode ser o app de SMS do celular: em **Configurações** → **Telefone e SMS** → **SMS** → **O
Erevos como app de SMS**, toque em **Tornar o Erevos o app de SMS**. A tela inicial passa então a mostrar os SMS e as
conversas do Erevos numa lista só.

> **O Erevos não criptografa SMS nem MMS.** Eles viajam como todo SMS, e ficam no armazenamento de SMS do próprio
> Android, onde qualquer app com permissão para ler SMS os vê e os backups do Android os guardam. Só as conversas do
> Erevos são criptografadas de ponta a ponta.

- **SMS de antes:** nada para importar. O Erevos mostra os SMS e MMS que já estão no celular, do armazenamento do
  próprio Android, onde eles ficam para qualquer outro app de SMS. O Android os guarda, sem selo do Erevos, como com
  todo app de SMS.
- **Se o Erevos não se tornar o app de SMS:** o Android 15 e posteriores podem bloquear isso para um app instalado
  pelo navegador. Em **Configurações** → **Telefone e SMS** → **SMS** → **O Erevos como app de SMS**, toque em **Abrir
  Apps padrão** → **App de SMS** → Erevos. Se o Android chamar isso de configuração restrita, abra as **informações do
  app Erevos**, toque em **⋮** no canto superior direito → **Permitir configurações restritas**, e escolha o Erevos de
  novo.
- **Quando chega um SMS:** um aviso diz "New message", sem quem o enviou nem o que diz. Se nenhum aparecer, **O
  Erevos como app de SMS** mostra **Permitir notificações** enquanto o Android os bloqueia.
- **Códigos de uso único:** um SMS que diz conter um código (de um banco, de um login), em qualquer um dos idiomas do
  app, ganha **Copiar código** abaixo dele na conversa, e no aviso dele também, sem que o código apareça ali; no
  Android 12 e posteriores, o botão do aviso pede para desbloquear o celular antes. Só os 4 a 8 dígitos dele são
  copiados, nunca um número de telefone, um valor, uma data ou uma hora, e o Android não mostra prévia deles. Qualquer
  app que leia a área de transferência pode lê-los, então cole o código logo.
- **Responder pelo aviso:** **Configurações** → **Telefone e SMS** → **SMS** → **O que um SMS diz, no seu aviso**,
  desligado no início, mostra no aviso de um SMS quem escreveu e o quê enquanto este espaço está aberto, com
  **Responder**, que envia um SMS simples pelo SIM em que chegou, e **Marcar como lida**. Quem vê a tela vê;
  bloqueado, ou com outro espaço aberto, o aviso volta a dizer só “Nova mensagem”, e um com código de uso único
  sempre.
- **Se nenhum SMS aparecer:** o Android 15 e posteriores bloqueiam a permissão de SMS para um app instalado pelo
  navegador. Em **Configurações** → **Telefone e SMS** → **SMS** → **O Erevos como app de SMS**, toque em **Permitir
  SMS**. Se o Android chamar isso de configuração restrita, abra as **informações do app Erevos**, toque em **⋮** no
  canto superior direito → **Permitir configurações restritas**, e permita SMS em **Permissões**. As conversas
  enviadas como RCS ("chat" no Google Messages) ficam nesse app e não aparecem. **O Erevos como app de SMS** diz
  quantas conversas de SMS o Erevos lê, ou por que não conseguiu lê-las.
- **Escrever para alguém com {=Erevos}:** vai pelo Erevos, criptografado de ponta a ponta, assim que o número da pessoa
  estiver vinculado ao contato dela. Vincule-o à mão na conversa de SMS, ou deixe um convite oculto encontrá-lo. A
  partir daí a conversa de SMS dela abre a conversa dela no Erevos.
- **Os SMS dela na conversa:** os SMS e MMS com o número dela, os de antes e os que chegam, aparecem entre as
  mensagens da conversa por ordem de hora, cada um com uma borda e marcado **SMS (sem criptografia)**, com o ✓ e as
  fotos dele. Segure um para copiá-lo, encaminhá-lo ou apagá-lo, como na conversa de SMS. Eles ficam nos SMS do
  celular, nunca no histórico selado da conversa; só aparece a conversa com aquele único número, não um MMS em grupo,
  e só enquanto o Erevos é o app de SMS ou pode ler SMS, nunca nas conversas ocultas. Os mais recentes aparecem
  primeiro: **Mostrar SMS anteriores**, acima deles, traz mais, e a busca da conversa também os encontra. Abrir a
  conversa lê todos os dela, também os anteriores, para que nenhum fique contado na tela inicial. Um número no cartão
  de contato dela faz o mesmo, sem vinculá-lo.
- **Um SMS comum para ela:** quando não há internet, por exemplo. **SMS comum** nos **Detalhes** da conversa abre a
  conversa de SMS dela para escrevê-lo ali, e **+** → **Enviar como SMS**, ou **Como SMS** quando você segura a seta
  de enviar, envia o que você digitou como SMS, depois de perguntar. Ele aparece na conversa como SMS. A operadora
  pode lê-lo. Um SMS não pode desaparecer nem responder a uma mensagem: com o cronômetro ativado, ou uma mensagem
  sendo respondida, o Erevos avisa quando pergunta.
- **Convites ocultos:** com o primeiro SMS para um número que não é contato, o Erevos também envia um convite oculto
  curto. Nenhum vai para o número de um contato do Erevos, vinculado ou no cartão de contato dele. Um celular sem
  {=Erevos} não mostra nada; um celular com {=Erevos} responde pelo servidor e os dois viram contatos. Ele responde sozinho só
  a um número que conhece, entre os seus contatos ou um para o qual você escreveu por SMS; para qualquer outro
  pergunta antes, **Um convite por SMS**, porque o remetente de um SMS pode ser falsificado. Cada número é consultado
  no máximo uma vez por mês, e **Desativar convites**, em **Configurações** → **Telefone e SMS** → **SMS** →
  **Descobrir o Erevos num número**, os interrompe.

**Por quê:** para que dois celulares com {=Erevos} se encontrem só a partir de um número de telefone, sem nenhum servidor
que conheça números. O convite é um SMS de dados, que os apps de mensagens não mostram, então um celular sem {=Erevos} não
mostra nada.

- **Todos os outros:** um SMS comum, marcado SMS. A operadora pode lê-lo, como lê todo SMS.
- **✓ e ✓✓✓:** um SMS seu mostra ✓ assim que foi enviado, e ✓✓✓ assim que o relatório de entrega da rede diz que ele
  chegou ao celular da pessoa, ou "não entregue". Algumas operadoras não enviam relatórios de entrega; então ele fica
  em ✓. O SMS não tem como dizer se foi lido.
- **Fotos, mensagens de voz e cartões de contato (MMS):** **+** → **Foto** acrescenta uma foto, reduzida para caber num
  MMS (cerca de 280 KB), sem nada nela além da imagem. Segure o microfone, sem nada digitado, para gravar uma mensagem
  de voz de até um minuto, enviada como MMS em AMR, o formato que os apps de mensagens dos celulares reproduzem. **+** →
  **Cartão de contato** envia um contato dos contatos do celular como vCard, sem as suas anotações sobre ele nem os
  grupos dele, e com a imagem dele só se ainda couber. **+** → **Figurinha** envia uma das figurinhas embutidas como a
  imagem dela, sozinha num MMS. As fotos, mensagens de voz e cartões de contato que chegam aparecem na conversa, para
  reproduzir ou salvar (**Salvar** abre um novo contato com os dados do cartão). Um MMS é tão aberto quanto um SMS: a
  operadora pode vê-lo.
- **Vídeos (MMS):** **+** → **Gravar um vídeo** pede ao app de câmera do celular um vídeo em qualidade de MMS, até
  30 segundos de imagem pequena, o que a maioria das câmeras respeita; **Vídeo do celular** só pega um que já seja
  pequeno o bastante, cerca de 280 KB, pois o Erevos não diminui vídeos. Um vídeo que chega mostra ▶ na conversa, e
  um toque o reproduz no app de vídeo do celular.
- **MMS no exterior:** um MMS espera na operadora até o celular baixá-lo pelos dados móveis, que no exterior podem
  custar. **Configurações** → **Telefone e SMS** → **SMS** → **MMS** os baixa na hora mas, a menos que você ligue,
  não em roaming: então um aparece na conversa como **MMS** com o tamanho e **Baixar (pode custar)**, e também em
  **MMS**, para um número ainda sem conversa. Desligado de todo, cada MMS espera um toque.
- **Onde você está:** **+** → **Localização** envia onde você está como um SMS com um endereço geo: e um link do
  OpenStreetMap, que qualquer celular abre. Um endereço geo:, ou um link do OpenStreetMap, Google Maps, Apple Maps ou
  Waze, num SMS que chega aparece como um lugar, para abrir no app de mapas; um link curto continua sendo um link,
  porque teria de ser buscado para saber o lugar.
- **Reações de um iPhone ou do Google Messages:** quando alguém sem {=Erevos} reage a um SMS seu, o celular dele a
  envia como palavras, Liked “Até às 8” ou Reacted 😂 to “Até às 8”: a conversa a mostra como 👍 ou 😂 sob a mensagem
  citada, a mais recente com essas palavras, e não como uma mensagem à parte; uma retirada (Removed a like from …)
  some. Por enquanto só são lidas as escritas em inglês; uma cuja mensagem não é encontrada fica como chegou.
- **Fixadas para você:** toque e segure uma mensagem e escolha **Fixar só para mim** para fixá-la acima da conversa. SMS
  não têm fixadas: ela fica só neste celular, criptografada com os dados de SMS do espaço, e a outra pessoa nunca fica
  sabendo.
- **Várias mensagens:** toque e segure uma mensagem e escolha **Selecionar**, depois toque em outras: **Copiar** as põe
  num só texto, **Encaminhar** as envia como uma só para o rascunho de outra conversa, e **Apagar** as apaga do celular,
  com **Desfazer** por alguns segundos.
- **Novo SMS:** na parte **SMS** da lista de conversas, o botão em baixo é **Novo SMS** e abre só isso, também com
  as conversas do Erevos ligadas.
- **Escolher o destinatário:** em **Novo SMS**, toque em **Contatos** para escolher entre seus contatos, com busca, ou
  apenas digite: os contatos cujo nome ou número combina com o que você digita aparecem sob o campo, e um toque o
  preenche. Um contato com vários números mostra uma linha para cada um. Em um grupo, cada contato escolhido é
  acrescentado aos números que já estão ali. São os contatos do telefone e, com o Erevos desbloqueado, os guardados só
  no Erevos e seus contatos do Erevos com número, nunca os nomes de conversas ocultas. Com só os SMS abertos, aparecem
  só os contatos do telefone. O Android pergunta antes se o Erevos pode lê-los.
- **MMS em grupo:** em **Configurações** → **Telefone e SMS** → **SMS** → **Novo SMS**, digite vários números
  separados por vírgulas e toque em **Escrever**. Toda mensagem vai para todos eles como um MMS, mesmo só texto, e as
  respostas deles chegam na mesma conversa, cada uma com quem a escreveu. Todos ali veem o número de todos, e a
  operadora vê tudo.
- **Dois chips:** o chip pelo qual enviar aparece acima do campo de mensagem; toque em **Escolher o chip** uma vez
  para deixar o Erevos vê-los. A sua escolha fica guardada para aquele número; até lá, o Erevos responde pelo chip em
  que chegou a última mensagem. Cada mensagem mostra o chip dela.
- **SMS mais tarde:** segure o **Enviar** redondo depois do campo, ou, com o SMS digitado, toque em **+** e depois em
  **Enviar mais tarde**, e escolha um horário, como numa conversa. O SMS aparece no fim da conversa marcado
  **Agendada**; toque nele para cancelá-lo. Ele vai nesse horário, também com o Erevos fechado e bloqueado; se o
  celular estiver desligado então, assim que for ligado e desbloqueado de novo. Até lá ele não está nos SMS do
  celular, onde outros apps o veriam, e a operadora não o tem. Ele espera trancado com uma chave do próprio celular
  (Android Keystore), não com a senha do seu espaço, pois o Android precisa enviá-lo enquanto o Erevos está bloqueado:
  a proteção que todo SMS tem depois de enviado, já que os SMS enviados ficam nos SMS do celular. Só texto, para um
  número.
- **Links:** um endereço web num SMS fica sublinhado, e abre como numa conversa, depois de você vê-lo inteiro.
- **Nomes dos seus contatos:** desativado no início, então os números de SMS aparecem como números. **Nomes**, acima
  da lista na parte **SMS**, os desbloqueia (assim como **Mostrar nomes dos meus contatos** em **Configurações** → **Telefone e SMS** →
  **SMS** → **Nomes dos seus contatos**): os nomes que os contatos do seu celular dão aos números de SMS, e as imagens
  que eles têm para eles, ou senão os dos seus contatos guardados só no Erevos, na lista e na conversa. Toque em
  **Nomes** de novo para ver só números. O Erevos só os lê para mostrá-los, e não guarda cópia.
- **Remetentes com nome:** um SMS de um nome em vez de um número, como o de um banco, abre para leitura, mas não pode
  ser respondido.
- **Lembrar-me:** segure uma mensagem para **Lembrar-me**: ela vai para **Conversa comigo** com o nome da conversa, e
  lembra você na hora que escolher.
- **Mensagens temporárias:** com o Erevos como app de SMS, **Mensagens temporárias**, em **Opções da conversa**, apaga
  deste celular os SMS novos da conversa esse tempo depois de enviados, ou assim que o Erevos voltar a rodar. O outro
  celular os guarda: um SMS não pode ser apagado lá. As mensagens que já estão aqui ficam.

### SMS criptografados quando nada mais funciona

Quando o servidor, o Nostr, os celulares por perto e o LoRa falham todos, um texto para um contato do {=Erevos} com número
vinculado pode ir por SMS, criptografado de ponta a ponta como qualquer mensagem do {=Erevos}. Fica desativado até você
ativar: para todos esses contatos em **Configurações** → **Telefone e SMS** → **SMS** → **SMS quando nada mais
funciona** (**Ativar para todos os contatos**), ou para um só nos **Detalhes** da conversa dele → **SMS quando nada
mais funciona**.

- **Quanto custa:** cada SMS custa o que diz o seu plano. Um texto curto ocupa 3 SMS e um mais longo até 10; no
  exterior um SMS pode custar bem mais.
- **O que a operadora vê:** qual número escreveu para qual, quando e quantos SMS, como em qualquer SMS; nunca o que foi
  escrito, que vai como a mesma mensagem criptografada que o servidor teria levado.
- **O que vai:** só textos e exclusões. Não fotos, arquivos, mensagens de voz, chamadas, reações nem as marcas de que
  uma mensagem chegou ou foi lida, nem textos com mais de umas 800 letras latinas (400 gregas), nem a primeiríssima
  mensagem para um contato novo, que leva as chaves. Essas esperam, marcadas **Aguardando**, como em
  [Como o Erevos escolhe o caminho](#paths). As conversas ocultas nunca vão por SMS.
- **Os dois celulares** precisam do {=Erevos} como app de SMS, e do número do contato vinculado à conversa dele. Os SMS
  são SMS de dados ocultos para o Erevos, que nenhum app de SMS mostra, e nada deles fica nos SMS do celular.
- **Por onde foi:** toque e segure a mensagem: o menu dela diz **Foi por SMS** ou **Veio por SMS**. **✓✓** chega assim
  que o servidor ou o Nostr estiverem acessíveis de novo: nenhum SMS volta sozinho.
- **Seu número para seus contatos do Erevos:** em **Configurações** → **Telefone e SMS** → **SMS** → **SMS quando nada
  mais funciona**, digite seu número com o código do país (como +55 11 91234 5678) e toque em **Dar meu número aos meus
  contatos do Erevos**. Só com esse seu sim, o Erevos dá seu número, criptografado, a cada um dos seus contatos do
  Erevos, e aos que você adicionar ou aceitar depois, e diz se o Erevos é o seu app de SMS. Nunca para uma solicitação
  de mensagem, nem a partir de conversas ocultas. Cada um o vê na conversa de vocês, numa linha com **Conectar** e
  **Não**: só o toque da pessoa o vincula, pois um número vinculado traz os SMS dele para essa conversa e é para
  lá que vai o SMS quando nada mais funciona, pelo que o plano dela cobra. **Parar de dar meu número** faz os celulares
  deles o desvincularem, mas quem o viu pode tê-lo guardado. Cada um deles dá o seu só com o próprio sim.

**Por quê:** o SMS chega a um celular sem internet nenhuma, onde houver rede móvel. Mas custa dinheiro e conta à
operadora quem fala com quem, o que o Erevos de outro modo esconde; por isso o SMS é o último caminho, e só quando você
escolhe.

> Ative só para quem você precisa alcançar assim. A operadora, e quem puder ver os registros dela, sabe por esses SMS
> que os seus dois números conversam, e quando.

### Manter os SMS em ordem

- **Segurar:** na lista, segure uma conversa de SMS para ver o que ela pode fazer: **Fixar no topo**, **Arquivar**,
  **Marcar como spam**, **Bloquear** e **Apagar**, e **Adicionar aos contatos** para um número que não é de nenhum dos
  seus contatos. Numa conversa, **⋮** no topo mostra o mesmo, e primeiro **Buscar nesta conversa**, **Mídia, links e
  arquivos**, **Ir para um dia** e **Exportar conversa** (veja [Primeiros passos](#start)), e um número assim também
  tem **Adicionar aos contatos** abaixo do nome: um novo contato com o número dentro.
- **Fixadas:** até 10 conversas de SMS ficam no topo da lista, com um alfinete. **Desafixar** deixa uma voltar ao seu
  lugar.
- **Conversas arquivadas:** fora da lista, em **Arquivadas** no topo da tela inicial. Uma volta à lista sozinha quando
  chega um novo SMS daquele número, ou com **Desarquivar**.
- **Nomes de MMS em grupo:** segure um MMS em grupo e escolha **Nomear aqui** para dar a ele um nome seu, só neste
  celular.
- **O próprio de uma conversa:** em **Opções da conversa**, uma conversa tem **Aparência da conversa**, como uma
  conversa do Erevos, e, com um número só, **Notificações**: silencie-a por um tempo ou sempre, ou dê a ela um som
  próprio, ou nenhum. Valem enquanto o espaço está aberto; com ele fechado, cada SMS avisa como dizem as
  configurações.
- **Opções da conversa:** o botão de controles deslizantes ao lado de onde você escreve, ou **⋯** no topo, abre todas
  numa lista arrumada, sempre à mão por longa que seja a conversa: **Notificações**, **Aparência da conversa**, o PIN,
  as capturas e as mensagens que desaparecem em **Esta conversa**, e depois pesquisa, mídia, um dia e exportar em
  **Encontrar**.
- **Lixeira:** uma conversa apagada espera na **Lixeira** 30 dias, e depois o Erevos a apaga dos SMS do celular. Até
  lá, **Recuperar** a põe de volta na lista; **Apagar agora** e **Esvaziar a lixeira** apagam na hora, de vez. Um SMS
  que chega depois de ela ir para a Lixeira aparece na lista de novo. Só o app de SMS pode apagar SMS.
- **Spam:** um filtro que funciona só no celular, por regras, e não envia nada a lugar nenhum. Um SMS de um número que
  não é contato e a que você nunca respondeu vai para o **Spam** quando tem um link com palavras que tentam enganar,
  como uma encomenda retida ou um prêmio, ou uma das palavras que você acrescenta em **Configurações** → **Telefone e
  SMS** → **SMS** → **Filtro de spam**. **Marcar como spam** e **Não é spam** decidem de vez para um número. Um SMS
  que as palavras do próprio filtro pegam (um link com palavras que tentam enganar, de um número de telefone que não está em nenhum contato do celular e a que você nunca respondeu) chega sem aviso e sem som, pois o celular também conhece essas palavras; qualquer outro spam, pelas suas palavras, suas regras ou do exterior, ainda mostra "New message", pois esse aviso chega antes de o Erevos ser aberto e o resto do filtro fica criptografado no espaço. Um número que você marcou como **Não é spam** ou deixa passar também chega em silêncio quando manda essas palavras, a não ser que esteja nos contatos do celular. Com o **Filtro de spam** desligado, todo SMS tem o seu aviso: o celular guarda só se o filtro está ligado, como diz o último espaço aberto.
  Cada conversa no **Spam**, na
  pasta e no topo da conversa, diz por que está ali: o número está bloqueado, você o marcou, a sua regra nomeia o
  remetente, um número do exterior, a sua palavra, ou um link e quais palavras.
- **Letras parecidas:** um SMS de golpe que troca uma letra por outra de outro alfabeto que parece igual, como um а cirílico numa palavra latina, ou esconde numa palavra uma marca que não se vê, não passa pelo filtro: ele lê as palavras como elas aparecem. Quem envia nunca é comparado assim, pois um remetente parecido com um permitido não é esse remetente.
- **Regras sobre quem envia:** em **Filtro de spam**, **Remetentes** aceita o nome de um remetente, como as lojas e os
  bancos enviam (letras, sem acentos nem maiúsculas), ou um número, onde \`*\` vale por qualquer coisa: \`+4470*\` é
  todo número que começa assim, \`1234*\` todo código curto que começa assim, e com o código do seu país conhecido,
  \`69*\` é também todo número \`+3069...\`. **Para o Spam** manda os dele para lá; **Deixar passar** tira dele as
  regras do filtro, como os do seu banco ou da sua família, embora um número que você marcou como spam, ou bloqueou,
  ainda vá para lá. **Mandar para o Spam números do exterior** manda todo número escrito com outro código de país que
  não o **Código do seu país**, que o Erevos tira dos números a que você responde e que você pode mudar. Um número
  escrito sem código é daqui. Toque numa regra para removê-la.
- **Bloquear:** **Bloquear** no menu de uma conversa, ou **Configurações** → **Telefone e SMS** → **SMS** → **Números
  bloqueados**, põe um número na lista de números bloqueados do próprio Android: o Android rejeita os SMS, MMS e
  chamadas dele, e todos os espaços e o app de telefone veem a mesma lista. Só o app de SMS ou o app de telefone podem
  vê-la e mudá-la.
- **Rascunhos:** o que você digita e não envia fica com aquela conversa, e a lista o mostra como **Rascunho**. Um SMS
  que não pôde ir também fica ali como rascunho.
- **Textos rápidos:** segure o **+** ao lado do campo, ou escolha **Textos rápidos** nele, para palavras curtas que
  você escreve com frequência (Estou a caminho, Te ligo depois): um toque põe um no campo, para enviar como está ou
  com mais. **Adicionar** guarda um seu, e segurar um o remove; a partir daí a lista é sua, guardada criptografada
  com os SMS do espaço, cada espaço a sua.
- **Desfazer envio de SMS:** um SMS que você envia espera antes 5 segundos no fim da conversa: toque nele nesse
  momento para trazê-lo de volta ao campo de mensagem. **Configurações** → **Telefone e SMS** → **SMS** → **Desfazer
  envio de SMS** define **Desativado**, 5 ou 10 segundos. Quando você sai do Erevos, ele vai na hora.
- **Quanto custa enviar:** um SMS mais longo mostra acima do campo uma linha com quantos caracteres tem e em quantos
  SMS vai: 160 caracteres num SMS, ou 153 em cada parte de um mais longo, mas 70, ou 67, assim que tem uma minúscula
  grega, um acento ou um emoji. **Configurações** → **Telefone e SMS** → **SMS** → **Sem acentos (mais barato)**
  envia um SMS simples sem acentos e o grego em maiúsculas, como os celulares antigos escreviam (ΚΑΛΗΜΕΡΑ), e volta
  a comportar 160; não um com emoji, nem um MMS.
- **Enviar de novo:** uma mensagem sua que não foi, ou não foi entregue, diz isso: toque nela para enviá-la de novo.
  Segure qualquer mensagem para **Encaminhar**, **Enviar de novo** e **Apagar**, com as palavras dela para selecionar
  e copiar; uma mensagem apagada também tem **Desfazer**.
- **Encaminhar:** segure uma mensagem → **Encaminhar**, depois digite um número e toque em **Escrever**, ou escolha um
  contato em **Numa conversa do Erevos**. Ela abre nessa conversa, para ler e enviar ali. Para um número, a imagem
  dela vai também, como MMS; para uma conversa, só as palavras.
- **Cada espaço com os seus:** os fixados, as conversas arquivadas, a Lixeira, as marcas de spam e os rascunhos
  pertencem ao espaço, selados com a senha dele. Os próprios SMS ficam nos SMS do celular: outro espaço os vê como
  estão, e um que está na Lixeira aqui aparece lá até ser apagado do celular.

### Nos seus dispositivos conectados

Os SMS do celular podem aparecer também nos [dispositivos conectados](#devices) deste espaço: um computador, um
navegador, um tablet. Lá você os lê e responde, e o celular envia a resposta como SMS. Fica desativado até você
ativar, no celular: **Configurações** → **Telefone e SMS** → **SMS** → **Também nos meus dispositivos conectados** →
**Enviar também os meus SMS aos meus dispositivos**.

- **O que vai:** as últimas 50 conversas da lista e de **Arquivadas**, cada uma com as suas últimas 50 mensagens, com
  criptografia de ponta a ponta como tudo o que os dispositivos compartilham. As mais antigas, as da **Lixeira** e do
  **Spam**, e as fotos ficam no celular: uma mensagem com foto diz **📷 Uma foto, no celular**. Os nomes vão só
  enquanto o celular os mostra (**Nomes dos seus contatos**).
- **Responder:** o que você escreve em um dispositivo aparece como enviando até o celular enviar, no chip que ele usa
  para esse número, e depois fica entre os do próprio celular. Uma que o celular não conseguiu enviar diz isso: toque
  nela para enviá-la de novo. O celular envia cada uma só uma vez, e no máximo 60 por hora dos dispositivos, para que
  um dispositivo perdido não mande uma enxurrada de SMS; uma que esperou mais de um dia não sai.
- **Lido:** uma conversa lida em um dispositivo fica marcada como lida também no celular.
- **Avisos:** um novo SMS dá um aviso também no dispositivo, como dizem as configurações de notificação dele.
- **Pelo celular:** os SMS vêm e vão só enquanto este espaço está aberto no celular, como tudo o que passa pelo
  celular. Num dispositivo as telas são as do celular, sem o que só o celular faz: apagar, bloquear, enviar mais
  tarde, fotos e convites.
- **Cada espaço com o seu:** o interruptor pertence ao espaço. Um lugar de conversas ocultas nunca envia os SMS aos
  dispositivos.
- **Desativar:** **Parar os SMS nos meus dispositivos**, no celular, tira os SMS de todos os dispositivos.

**Por quê:** só o celular tem um chip, então só o celular envia e recebe SMS. Os dispositivos os veem pelo celular,
com criptografia de ponta a ponta como o resto, e a operadora não vê nada além do que via antes.

## Telefone {#phone}

**Como fica:** **Chamadas** tem o título nas cores da edição, **Recentes**, **Teclado** e **Favoritos** lado a lado
num vidro, dois mosaicos sobre as chamadas (**Perdidas hoje**: um toque mostra só as perdidas; os rostos dos teus
favoritos: um toque liga) e as chamadas de cada dia num vidro. A engrenagem no topo abre as **Configurações** do
telefone; **Contatos** está na barra em baixo. Em **Contatos**, os contatos de cada letra são um vidro sob a letra, as
letras ao lado levam até eles e os teus favoritos aparecem no topo como rostos.

No Android, o Erevos pode ser o app de telefone do celular: em **Telefone** no menu, toque em **Configurações** →
**Tornar o Erevos o app de telefone**. Toda chamada passa então a aparecer na tela de chamada do próprio Erevos, e os
links tel: e o botão de chamada do celular abrem o teclado do Erevos. **Telefone** também abre pelo fone no topo da
tela inicial, e tem um ícone próprio nos apps do celular, **Telefone**, verde com um fone sobre a marca do Erevos, que
abre o teclado. Cada um deles, como um link tel:, o abre assim que o Erevos estiver desbloqueado: com uma senha, depois
de você digitá-la, a menos que o Telefone abra sem ela (veja A senha do Erevos, abaixo). Até lá, um cartão no topo diz
**O Erevos não é o app de telefone**; num celular pequeno ele mostra só esse título, e tocar nele abre as
**Configurações** do Telefone.

- **Chamadas de emergência:** um número de emergência (112, ou o do seu país) é chamado na hora, sem perguntar o
  SIM: o Android escolhe. Com o Erevos bloqueado e o Telefone atrás da senha, **Chamada de emergência** na tela da
  senha abre o teclado de emergência do Android, sem senha.
- **Buscar contatos:** no topo do Telefone, digite um nome, um número ou parte de um deles: os contatos com número
  aparecem no lugar das abas, cada número numa linha própria. Toque num para ligar, ou segure-o para pô-lo no
  teclado. Procura nos contatos do celular e, com o Erevos desbloqueado, nos guardados só no Erevos e nos seus
  contatos do Erevos com número; nunca nas conversas ocultas.
- **Contatos ao discar:** enquanto você digita no **Teclado**, os contatos que ele encontra aparecem numa lista acima do
  número: um cujo número contém os dígitos digitados, ou cujo nome começa com eles nas letras das teclas, como 2 para ABC
  (e ΑΒΓ). Cada tecla mostra suas letras no idioma do app. Toque num contato para ligar, ou segure para pôr o número dele
  no teclado. Numa tela pequena, onde não há espaço acima do número, o primeiro aparece acima das teclas e **mais**, ao
  lado, lista os outros.
- **A tela de chamada:** quem liga, ou para quem você liga, com o nome e a foto que os contatos do seu celular dão a
  essa pessoa; enquanto o Erevos está desbloqueado, um número vinculado a um dos seus contatos do Erevos mostra o nome
  que você deu a ele, e o número de um contato guardado só no Erevos também; o de um contato de conversas ocultas
  abertas, só enquanto elas estão abertas. Ela aparece sobre a tela de bloqueio e não precisa de senha, pois uma
  chamada tem de ser atendida com o Erevos bloqueado. Uma chamada que chega mostra **Answer**, **Decline** e
  **Message**, e o Android toca com o toque próprio do contato; as teclas de volume o silenciam. Numa chamada:
  **Mute**, **Keypad** para os tons que um menu pede, **Speaker**, **Hold**, **Add call** e
  **End**. No ouvido, a tela se apaga. Ela se parece com o Erevos: atrás, a Seda na sua cor de destaque, a foto com
  ondas saindo dela, e os botões num painel de vidro embaixo, com um **End** largo; clara ou escura como o Erevos. Com
  os **Efeitos de movimento** desligados, nada se move. As chamadas do próprio Erevos com uma pessoa ficam iguais.
- **Para onde vai o som:** com um dispositivo Bluetooth ou um fone de ouvido, o botão ao lado de **Keypad** diz para
  onde vai o som, e um toque deixa você escolher: o celular, o alto-falante, o fone de ouvido ou o dispositivo
  Bluetooth.
- **Uma segunda chamada:** uma que chega durante uma chamada mostra **Hold and answer**, **End and
  answer** e **Decline**. Com uma chamada em espera, a linha abaixo do nome diz isso: toque nela, ou em **Swap**,
  para falar com a outra. **Merge** junta as duas numa chamada, quando a sua operadora permite.
- **Uma conferência:** com as chamadas mescladas, a tela de chamada lista as pessoas que estão nela no lugar da
  foto. Ao lado de cada uma, **Separar** fala só com ela enquanto as outras aguardam em espera, e **Encerrar** tira
  só ela; cada um aparece só onde a operadora permite.
- **Videochamadas pela operadora:** onde o seu chip e a rede as suportam (ViLTE, por 4G ou 5G), uma videochamada
  recebida mostra **Atender com vídeo** e **Só áudio**; na chamada, o outro lado aparece em tela cheia e a sua
  câmera num canto, com **Desligar câmera** e **Trocar câmera**. Uma chamada sem vídeo mostra **Vídeo** quando os
  dois lados podem, e quando o outro pede, o Erevos pergunta a você: **Ligar vídeo** ou **Continuar só com áudio**.
  Para começar uma, digite o número e toque em **⋯** → **Videochamada**. O Android pede a câmera uma vez. Como
  qualquer chamada telefônica, a operadora a transporta e pode vê-la; nada disso aparece onde a rede não tem
  videochamadas.
- **Recusar com uma mensagem:** **Message**, numa chamada que toca, a recusa com uma resposta rápida, ou uma que você
  escreve, que o seu celular envia a quem liga como SMS; ela aparece entre os seus SMS. Em **Telefone** →
  **Configurações**, **Respostas rápidas** as muda: **Adicionar uma resposta**, **Remover**, **Salvar** e **Usar as
  respostas de sempre**. Elas ficam guardadas no celular, sem selo, pois a tela de chamada as mostra com o Erevos
  bloqueado.
- **Gravar uma chamada:** desativado até você ativar em **Telefone** → **Configurações** → **Gravação de chamadas**.
  Precisa do Android 12 ou mais novo e do **Shizuku**, um aplicativo gratuito e de código aberto, pois o Android não
  dá o som de uma chamada a nenhum aplicativo. O botão ali abre a página dele: baixe o .apk mais novo, instale, abra
  e siga os passos (depuração por Wi-Fi), e depois toque em **Permitir** no Erevos. O Shizuku para sempre que o
  telefone reinicia: abra-o e inicie-o de novo, ou deixe-o iniciar sozinho nas configurações dele. Em uma chamada,
  **Gravar** pergunta antes se a outra pessoa concorda: pergunte a ela, como a lei exige na Grécia e em muitos
  outros países. Depois uma voz diz na linha que a chamada está sendo gravada; se o telefone não a aceitar, a tela
  diz para você mesmo dizer. Uma linha vermelha mostra há quanto tempo. **Parar gravação** termina, assim como o fim
  da chamada ou outra chamada que você atenda. Chamadas de emergência e com várias pessoas não são gravadas.
  Funciona com o Erevos bloqueado: a gravação é criptografada enquanto é feita, para o espaço que você abriu por
  último, e entra quando esse espaço se abre. Então ela fica em **Gravações**, no Telefone: **▶** a toca, e um toque
  na linha oferece **Retornar a ligação**, **Enviar um SMS**, **Salvar uma cópia fora do Erevos** (lá sem
  criptografia) e **Apagar esta gravação**. Uma chamada longa fica em partes de meia hora. Ela entra criptografada
  nos seus backups. Alguns telefones dão só um lado, e então a lista diz. O Shizuku mantém aberta uma porta para
  desenvolvedores: tenha-o só se quiser gravar, e não permita nele nenhum aplicativo que você não conheça.
- **O teclado:** em **Telefone**, digite um número e toque em **Ligar**; segure **0** para o +. Ao segurar, o campo
  do número cola um. **Add call**, durante uma chamada, o abre assim que o Erevos estiver desbloqueado.
- **Correio de voz:** com o teclado vazio, segure o **1** (marcado oo) para ligar para o seu correio de voz, pelo
  chip escolhido acima de **Ligar**. Se o chip não tiver número de correio de voz, o Telefone diz: a operadora o
  fornece. Onde a sua operadora envia as mensagens como gravações (correio de voz visual), **Correio de voz**
  aparece ao lado de **Favoritos**: cada mensagem com quem deixou, quando, quanto dura e as palavras dela quando
  vieram. **▶** toca, **■** para; um toque na linha oferece **Retornar a ligação**, **Enviar um SMS** e **Apagar
  esta mensagem de voz**. **Ligar para o correio de voz** no alto liga para ele. O Erevos toca do armazenamento do
  Android e não guarda cópia; com o Erevos bloqueado a aba não aparece.
- **Discagem rápida:** com o teclado vazio, segure uma tecla de 2 a 9 para ligar para o número dela. Uma tecla sem
  número deixa você escolher um: digite um nome ou um número e toque no contato, ou **Usar** o número digitado. Em
  **Telefone** → **Configurações**, **Discagem rápida** mostra as oito teclas; toque numa para mudá-la ou esvaziá-la.
  A discagem rápida fica criptografada no espaço e funciona com o Erevos desbloqueado. Enquanto o Telefone abre sem
  senha, **Discagem rápida também com o Erevos bloqueado** (desligada no início) faz ela funcionar ali também: uma
  cópia dos números, sem os nomes, fica então no celular fora do espaço, e quem segurar o celular desbloqueado pode
  ligar para eles. Um espaço por vez. Ela pode mostrar que o espaço existe: quem vir outro espaço seu encontra as
  teclas ligando para números que não são daquele espaço. A cópia é apagada quando o Telefone volta a ficar protegido
  pela senha, quando o bloqueio é desativado e quando uma segunda senha é removida ou definida de novo com outro espaço
  aberto; ligue-a de novo então. Um backup guarda só de qual espaço ela é, nunca os números: depois de uma
  restauração, esse espaço grava a cópia de novo assim que abre. Segurar uma tecla sem número mostra onde ativá-la.
- **Configurações de chamada:** em **Telefone** → **Configurações**, **Configurações de chamada** abre as telas do
  próprio Android para o que a operadora guarda das chamadas de cada chip: **Encaminhamento, espera e o seu número**
  e **Número do correio de voz**; com dois chips, toque primeiro no chip. Em **Perguntar à operadora**, cada botão
  disca o código da rede (**Verificar** o encaminhamento \`*#21#\`, **Desativar tudo** \`##002#\`; chamada em espera
  \`*#43#\`, **Ativado** \`*43#\`, **Desativado** \`#43#\`; mostrar o seu número \`*#31#\`), e a resposta aparece
  numa mensagem do Android. Para ocultar o seu número em uma só chamada, digite \`#31#\` antes do número.
- **Dois chips:** acima de **Ligar**, toque no chip pelo qual ligar; na primeira vez, **Escolher o chip** pede ao
  Android que deixe o Erevos vê-los. Um número para o qual você liga sem escolher pergunta **Ligar com** qual. O
  Erevos guarda o chip que você usou para cada número, selado no espaço, e liga por ele da próxima vez. A tela de
  chamada nomeia o chip de cada chamada.
- **As chamadas:** em **Telefone**, **Recentes** lista o histórico de chamadas do Android, as mais novas primeiro, sob
  cada dia: quem, que chamada foi, por qual chip, e como. **Todas**, **Perdidas**, **Recebidas**, **Realizadas** e,
  depois que uma chamada foi bloqueada, **Bloqueadas** a filtram; com dois chips, **Chip 1** ou **Chip 2** mantém as
  chamadas desse chip. Chamadas seguidas com o mesmo número aparecem uma vez, com quantas foram. **☏** retorna a
  ligação; um toque na linha mostra as chamadas dela, quanto tempo durou cada uma, e **Ligar** (com dois chips, um
  para cada), **Enviar um SMS**, **Adicionar aos contatos** para um número que não é de nenhum dos seus contatos, e
  **Alterar o número antes de ligar**. Vistas ali, as chamadas perdidas saem do aviso do Android, e esse aviso abre
  **Recentes**.
- **Apagar chamadas:** nas chamadas da linha, **Apagar esta chamada** (ou **Apagar estas 3 chamadas**, para uma linha
  de várias) as apaga do histórico de chamadas do Android, **Apagar** ao lado de uma de várias apaga só essa, e
  **Apagar todas as chamadas com este número**, quando ele tem mais, apaga todas, também as mais antigas.
  **Desfazer** aparece por alguns segundos antes; até lá elas só ficam escondidas.
- **Favoritos:** os contatos com estrela nos contatos do seu celular, com as fotos deles. Um toque liga para o número
  padrão do contato, ou pergunta qual quando há vários e nenhum é o padrão; ao segurar, mostra todos.
- **Mais para um número:** assim que um número é digitado no teclado, **⋯** ao lado oferece **Adicionar aos contatos**, **Adicionar a um contato existente** (os seus contatos se abrem: toque naquele a que juntar o número, ou crie um novo), **Enviar um SMS** e **Copiar o número**. Em **Recentes**, as chamadas da linha oferecem o mesmo, e **Abrir o contato** para um número que é um dos seus contatos. Em **Favoritos**, mantenha pressionado um contato para ver os números dele, cada um com **Enviar um SMS** e **Copiar o número**, e **Abrir o contato**. Todos têm também **Falar no {=Erevos}**: abre a conversa de quem tem o número, ou oferece convidá-lo. Com o Erevos bloqueado, o Telefone só liga e copia um número: sem SMS, sem alterações nos seus contatos. Cada tecla, **Ligar** e o Enter do teclado dão uma vibração curta; em **Configurações** → **Aparência** → **Vibrar ao tocar** desliga isso. Veja [Aparência](#appearance).
- **Chamadas por Wi-Fi e voz HD:** a tela de chamada diz isso abaixo do nome quando uma chamada passa pelo Wi-Fi ou
  com voz HD, e **Recentes** diz isso para cada chamada.
- **Bloqueio:** em **Telefone** → **Configurações**, **Bloquear telemarketing** bloqueia chamadas dos números que
  alguns países reservam para telemarketing: França (01 62, 01 63, 02 70, 02 71, 03 77, 03 78, 04 24, 04 25, 05 68,
  05 69, 09 48, 09 49 e 09 475 a 09 479, pela decisão 2022-1583 da ARCEP), Espanha (400, desde 17 de outubro de
  2026), Chile (809), Índia (140) e Brasil (0303, que quem faz essas ligações lá pode omitir desde agosto de 2025).
  Outros países não reservam esses números, ou o Erevos não tem certeza de que reservam, então nada é bloqueado para
  eles. Em **Números que começam com**, digite o começo de mais números a bloquear, com o código do país (+33 162) ou
  como você o disca aqui (0162), e toque em **Bloquear**; **Remover** tira um. Eles nunca bloqueiam um número que
  está nos contatos do seu celular. Uma chamada bloqueada não toca e não deixa aviso; ela aparece em **Recentes**, em
  **Bloqueadas**. O Android pergunta uma vez se o Erevos pode filtrar chamadas (**Deixar o Erevos filtrar
  chamadas**): sem isso, uma chamada bloqueada toca um instante antes de o Erevos encerrá-la. O que está bloqueado é
  o mesmo em todos os espaços, então não diz nada de outro, e fica guardado no celular sem nomes.
- **Números bloqueados:** em **Telefone** → **Configurações**, **Números bloqueados** é a própria lista do Android, a
  mesma de **Configurações** → **Telefone e SMS** → **SMS** → **Números bloqueados**: digite um número e toque em
  **Bloquear**, ou toque num para desbloqueá-lo. Em **Recentes**, as chamadas de uma linha mostram **Bloquear este
  número** ou **Desbloquear este número**, com **Desfazer**. O Android rejeita as chamadas deles antes de tocarem, e
  os SMS e MMS deles. Todos os espaços veem a mesma lista.
- **Números desconhecidos e spam:** para um número que não está nos seus contatos, a tela de chamada diz abaixo do
  número de onde ele é (o país e a bandeira, e a cidade de um fixo quando o número indica) e se é celular, fixo,
  gratuito ou de tarifa premium: lido só do número, no celular. Em **Telefone** → **Configurações**, **Lista de
  spam** baixa inteira uma lista de números conhecidos por spam do endereço https:// que você digita: um número por
  linha com o código do país, ou o começo de números seguido de \`*\`, e depois que tipo de chamadas são. O Erevos
  não tem uma própria; escolha uma lista em que confie. Sem Tor, o servidor da lista vê o endereço de internet do
  celular, e o Erevos avisa antes. A tela de chamada de um número da lista mostra **Possível spam**; **Chamadas de
  spam em silêncio** as faz tocar sem som (Android 10 em diante), nunca as de um contato. Em **Recentes**,
  **Denunciar como spam** num número que não está nos seus contatos o adiciona só neste celular, e **Não é spam** o
  tira; **Esquecer minhas denúncias** as apaga. Nenhum número é procurado em lugar nenhum. **Baixá-la de novo toda
  semana** a traz de novo do mesmo endereço quando ela tem uma semana, com o Erevos desbloqueado, pelo Tor quando o
  caminho Tor do espaço está ligado; fica desligado até você ligar.
- **Um grupo de contatos por um tempo:** em **Telefone** → **Configurações**, **Bloquear um grupo de contatos** lista
  os grupos (os marcadores) dos contatos do seu celular. **Bloquear** ao lado de um bloqueia as chamadas dos contatos
  dele **Por uma hora**, **Até amanhã de manhã** (7:00) ou **Até eu liberar**; a linha abaixo do grupo diz até
  quando, e **Liberar** termina antes. Uma chamada assim é bloqueada como as outras: não toca, e aparece em
  **Recentes**, em **Bloqueadas**. O Erevos só lê os grupos, e guarda o id do grupo e a hora, não o nome dele.
  Enquanto um grupo está bloqueado, a tela **Telefone** diz isso no topo, até quando, com **Liberar**.

**Por quê:** uma chamada é filtrada também com o Erevos bloqueado, então o que está bloqueado não pode ser selado
dentro de um espaço; e guardado igual para todos os espaços, não mostra nada de nenhum deles.

- **A senha do Erevos:** a tela **Telefone**, com o teclado, as chamadas e os favoritos, fica atrás dela como o resto
  do Erevos. Só a tela de chamada não fica, a menos que você deixe o Telefone abrir sem ela: em **Telefone** →
  **Configurações**, **Abrir o Telefone sem a senha** (desativado no início, e mostrado só enquanto o Erevos tem
  senha). Com o Erevos bloqueado, o ícone do Telefone, um link tel: e o aviso de uma chamada perdida abrem então o
  teclado, **Recentes** e **Favoritos**, que o Android guarda para todo app de telefone, só com os nomes dos contatos
  do celular: nunca os guardados só no Erevos ou das conversas ocultas, e nenhum chip guardado para um número. Ali
  você pode ligar, nada mais: nada de apagar, bloquear, SMS ou adicionar aos contatos. **Abrir o Erevos** no topo
  mostra a tela da senha, assim como o próprio ícone do Erevos depois que o Erevos ficou em segundo plano por mais de
  30 segundos, a menos que tenha sido uma chamada feita ali que o tirou da tela. **Proteger o Telefone com a senha de
  novo** desativa isso.
- **Se o Erevos não se tornar o app de telefone:** como no SMS, o Android 15 e posteriores podem bloquear isso para um
  app instalado pelo navegador. Em **Configurações**, toque em **Abrir Apps padrão** → **App de telefone** → Erevos.
  Se o Android chamar isso de configuração restrita, abra as **informações do app Erevos**, toque em **⋮** no canto
  superior direito → **Permitir configurações restritas**, e escolha o Erevos de novo. **Permitir chamadas e
  contatos** aparece enquanto o Android ainda bloqueia as chamadas, o histórico de chamadas ou os contatos.
- **Depois de o celular reiniciar:** até você desbloquear o celular pela primeira vez, quem atende é a tela de
  chamada do próprio Android.
- **O que é uma chamada telefônica:** uma chamada telefônica comum, como em todo app de telefone: a operadora a leva e
  pode ouvir. As chamadas para os seus contatos do Erevos a partir de uma conversa são outra coisa: criptografadas de
  ponta a ponta, pela internet.

## Contatos {#contacts}

No Android, **Contatos** no menu mostra os contatos do celular: os que estão nos contatos do próprio Android, que os
seus outros apps também usam, então não há nada para importar. O Android pergunta uma vez se o Erevos pode lê-los e
alterá-los (**Permitir contatos**). Eles também abrem pela pessoa no topo da tela inicial, e têm um ícone próprio nos
apps do celular, **Contatos**, violeta com uma pessoa sobre a marca do Erevos, que os abre atrás do bloqueio do
Erevos: com uma senha, depois de você digitá-la.

- **Encontrar alguém:** **Buscar contatos** procura em todos os campos: nomes, números (seja qual for a forma como
  estão escritos, com ou sem o código do país), e-mails, endereços, a empresa, o aniversário e a nota. **Favoritos**
  mostra só os contatos com estrela.
- **Um contato:** toque num para ver tudo dele. Toque num número para ligar{~, ou em **SMS** ao lado dele para escrever
  para ele no Erevos}; toque num e-mail ou num endereço para abri-lo. **Adicionar aos favoritos** no topo dá a ele uma
  estrela, nos contatos do Android, para que o app de telefone também o liste entre os favoritos.
- [~] **No topo de um contato:** se você conferiu pessoalmente que são eles, e de quantas formas vocês falam: Erevos, as
  conversas unidas a eles em outras redes e SMS. **Mensagem** escreve pela mais segura, criptografada onde houver uma;
  **Ligar** e **Vídeo** vão pelo Erevos quando estão nele. Quando a mais segura é a conversa no {=Erevos}, **Mensagem** passa a ser **Falar no {=Erevos}**.
- **As partes de um contato:** ao lado da estrela, **✎ Editar**; abaixo de **Onde vocês falam** vêm os seus
  **Detalhes** (números, e-mails, endereços, aniversário, nota, grupos), **Notificações e aparência** (o toque dele),
  **Guardar e mover** (o código QR, um arquivo .vcf, onde ele fica) e **Perigoso** (**Apagar**). **Ajustes da conversa no Erevos**, na parte do Erevos, abre os ajustes daquela conversa: mensagens que somem, como chegam, o que veem, o número de segurança. A foto também pode ser **A foto da conversa no Erevos**, a que você deu àquela conversa.
- [~] **Onde vocês falam:** num contato, primeiro a conversa no Erevos e os SMS do número dele, depois as conversas
  unidas a ele, cada uma com **Mensagem**, e cada uma diz numa palavra como guarda suas mensagens: **Criptografada**,
  **Sem criptografia**, ou que o próprio serviço as lê. **Silenciar** no topo silencia a conversa no Erevos.
- [+] **Em outras redes:** em um contato, ou em qualquer conversa mantida pressionada no início, em **A mesma pessoa
  em outro lugar**, **Juntar uma conversa dela** mostra suas outras conversas, as do Erevos e as de SMS, XMPP, Nostr,
  Matrix, Telegram, Signal, Session e Messenger; toque em **É essa pessoa** na dela, e ela aparece em **Em outras
  redes**, com **Mensagem** para escrever lá. Qualquer conversa se junta a qualquer outra, e juntada a uma das
  conversas de uma pessoa, fica juntada a todas. Só você as junta: o Erevos nunca faz isso porque um nome, uma foto
  ou um número parecem iguais. Cada conversa mantém a sua rede e as suas chaves, então confira-as nessa conversa;
  nada é enviado por uma rede para outra. **Não é** desfaz.
  Uma conversa já junta a outra pessoa mostra, antes de escolher, o que vem junto; **Não é** devolve as duas pessoas
  como estavam. Sem outra rede ativa, ative uma em **Módulos**.
  Uma conversa SMS com um dos números do próprio cartão de contato, exatamente esse, é a conversa do cartão: ela se
  junta sozinha ao cartão, como os SMS de um contato do Erevos estão na conversa dele, e **Não é** a mantém à parte. Um número que está em mais de um cartão não se junta sozinho a nenhum.
- [+] **Antes de unir:** **É essa pessoa** mostra primeiro o que a união faz, um cartão e quantos meios, e **Unir num cartão** os une; **Cancelar** os deixa separados.
- [+] **Uma conversa por pessoa:** as conversas juntadas a uma pessoa aparecem no início como uma só linha, a que se
  moveu por último, com o sinal da sua rede na imagem; fixar, arquivar, silenciar e marcar valem para cada conversa
  dela. Toque nela, e cada mensagem dessa pessoa, de cada rede, aparece em um só lugar, cada uma com sua rede acima, e
  as conversas dela ficam lidas. **Vai por** diz por qual rede vai o que você escreve: a da última mensagem dela, e um
  toque nela a muda. **Enviar** envia o texto lá, como essa conversa faz; arquivos, mensagens de voz, respostas e uma
  mensagem que some sozinha você envia em cada conversa, que abre com um toque em uma mensagem. Se não for, suas
  palavras ficam aqui. Uma conversa trancada com o próprio PIN continua sendo uma linha à parte e fora da vista única,
  e as conversas de um lugar oculto nunca são juntadas.
  Ela parece qualquer conversa, com seus balões e seus dias, e abre na mensagem mais nova. Uma conversa SMS com um
  número também se junta, então as conversas dela se juntam em qualquer combinação; um texto que vai por SMS abre a
  conversa SMS dela com suas palavras, para enviar lá.
- **Novo contato** e **Editar:** nome e sobrenome, empresa e cargo, quantos números, e-mails e endereços você
  precisar, cada um com o seu tipo (**Celular**, **Casa**, **Trabalho**, **Outro**), um aniversário (dia/mês/ano, ou
  dia/mês) e uma nota. Um contato novo fica guardado **Só neste celular**, ou numa conta com a qual o celular
  sincroniza contatos (Google), como você escolher. O que o Erevos não mostra de um contato, como os dados próprios de
  outro app, fica como estava.
- **Foto:** toque na imagem no topo de um contato para **Escolher uma foto** das fotos do celular, **Tirar foto** com
  a câmera, ou **Remover a foto**. Você a corta em quadrado, e o Erevos a redesenha, para que nada do que a foto
  dizia além da imagem (um lugar, um celular) fique guardado. Ela fica com o contato nos contatos do Android, onde o
  celular a mostra quando a pessoa liga.
- **Toque:** num contato, **Escolher toque** abre o seletor do próprio Android, com os sons do celular e os que você
  adicionou; o celular toca com ele quando esse contato liga. **Toque padrão** ali devolve o do próprio celular.
- **Arquivos .vcf:** **Importar de um arquivo .vcf** no menu de Contatos lê um arquivo vCard que outro celular ou app
  salvou (qualquer versão dele, também a de celulares gregos antigos) e guarda os que ainda não estão entre os seus
  contatos, com as fotos deles: **Só no Erevos**, escolhido no início, selados neste espaço (abaixo), ou, como você
  escolher em **Salvo em**, nos contatos do Android, **Só neste celular** ou numa conta, também com os grupos deles,
  onde qualquer app com permissão para ler os contatos os vê. **Salvar como arquivo .vcf** ali salva os contatos
  mostrados (todos, os favoritos, um grupo, ou o que a busca encontrou) num único arquivo, numa pasta que você escolhe;
  num contato, salva só esse. O arquivo fica fora do Erevos e sem selo: qualquer pessoa que o tenha pode ler os
  contatos.
- **Códigos QR:** **Código QR** num contato mostra o vCard dele como código QR, que a câmera de outro celular lê como
  um contato a adicionar: o nome, os números, os e-mails, os endereços e a nota dele, sem a foto (uma nota longa ou
  muitos endereços ficam de fora para caber). Quem o vê pode lê-lo. **Ler o código QR de um contato** no menu lê um a
  partir de uma foto que você tira ou escolhe, aqui no celular, e começa um novo contato com ele, salvo só quando você
  o salva. O código QR do {=Erevos} de alguém começa um com o ID do {=Erevos} dele.
- **Duplicados:** **Encontrar duplicados** no menu lista os contatos que parecem ser a mesma pessoa guardada duas
  vezes: o mesmo nome (as palavras dele em qualquer ordem), número ou e-mail. **Mesclar** mantém o mais completo
  deles, com todos os números, e-mails e endereços dos outros, as notas deles, e a foto, o toque, a estrela e os
  grupos deles quando ele não tem, e apaga os outros; **Mesclar todos** faz isso para todos os conjuntos. **Não são
  iguais** esconde um conjunto até você abrir a lista de novo.
- **Aniversários:** o chip **Aniversários** abaixo da busca lista os contatos com aniversário, o próximo primeiro, com
  quantos dias faltam e a idade que a pessoa faz. **Lembretes de aniversário** no menu (desativado no início) põe um
  aviso na manhã de cada um, a partir das 9:00, mesmo com o Erevos fechado; na tela de bloqueio ele diz só que há um
  aniversário. São só os aniversários dos contatos do celular, nunca os de contatos guardados só no Erevos.
- **Contatos do chip** no menu lê os contatos dos chips do celular e copia os que ainda não estão no celular (todos
  escolhidos no início) para os contatos do Android, só neste celular ou numa conta. O chip fica com os dele.
- **Só no Erevos:** em **Salvo em**, um contato novo pode ser guardado **Só no Erevos** em vez disso: selado neste
  espaço como as conversas dele, nunca nos contatos do Android, para que nenhum outro app ou conta o veja, e outros
  apps mostrem só o número dele; a tela de chamada do Erevos mostra o nome dele enquanto o Erevos está desbloqueado.
  Ele tem um cadeado na lista, e o chip **Só no Erevos** mostra só esses.
  **Guardar só no Erevos** num contato do celular o traz para dentro, com a foto e a estrela, e o apaga dos contatos
  do celular; **Mover para os contatos do celular** o leva de volta para fora. A foto dele fica selada com ele.
  Grupos, toques e lembretes de aniversário são do Android, então ele não tem nenhum. Uma chamada{~ ou SMS} para ele
  ainda passa pelo celular, e aparece no registro de chamadas{~ e nos SMS do celular} como qualquer outra. Um backup do
  Erevos guarda esses contatos, selados.
- **Nas conversas ocultas:** **Contatos** no topo das conversas ocultas abertas lista os próprios contatos delas,
  guardados só ali e selados com elas: eles não aparecem em nenhum outro lugar, nem nos contatos do espaço, e a tela
  não mostra nada assim que as conversas ocultas fecham. Um contato novo ali é sempre um dos delas. Pode-se dar uma
  foto a um, pois as conversas ocultas continuam abertas enquanto você a escolhe ou tira. O menu delas tem só o que é
  delas: **Importar de um arquivo .vcf** guarda os contatos de um arquivo com elas, selados, nunca nos contatos do
  celular; **Salvar como arquivo .vcf** salva os mostrados, ou um no cartão dele, numa pasta que você escolhe (fora do
  Erevos e sem criptografia); **Ler o código QR de um contato** começa um dos contatos delas. Um ID do {=Erevos}
  digitado ou lido ali adiciona a pessoa às conversas ocultas, nunca às do espaço. Ligar para um deles pelo app de
  telefone fecha as conversas ocultas assim que o Erevos fica fora da tela por mais de 30 segundos, e aparece no
  registro de chamadas dele.
- **ID do {=Erevos}:** o ID do {=Erevos} de um contato é o link de contato que o {=Erevos} dele mostra, em **Copiar meu link de
  contato** ou como o código QR dele. No cartão de um contato, ou em **ID do {=Erevos}** quando você escreve um, cole-o,
  ou leia-o com **Tirar foto do código QR** ou **Escolher foto do código QR**: **Adicionar ao Erevos** (ou
  **Salvar**) o adiciona às suas conversas do Erevos, que abrem com ele, e vincula o contato a ele, e a conversa
  recebe o nome do contato se não tiver um próprio. Um contato que é um contato do Erevos mostra o começo da chave
  dele como **ID do {=Erevos}**.
- **Contatos do Erevos:** um contato que é a mesma pessoa que um dos contatos do Erevos das suas conversas aparece
  como um só cartão com ele: por um número vinculado a ele no Erevos, pelo ID do {=Erevos} dele, ou com **Escolher nas
  minhas conversas no {=Erevos}** no cartão dele, um vínculo selado no espaço, nunca nos contatos do Android (**Não é
  este contato do Erevos** o desfaz). O cartão tem então **Falar no {=Erevos}**, **Ligar** e **Vídeo**, criptografados de ponta
  a ponta pelo Erevos em vez da operadora. Um contato das conversas que não corresponde a nenhum contato tem um cartão
  próprio, onde **Adicionar aos contatos** cria um e **Vincular a um dos meus contatos** o vincula a um
  que você tem, cujo cartão passa então a mostrá-lo; o chip **Contatos do Erevos** lista todos eles. Na lista, um escudo verde ao lado de um contato quer dizer que você o verificou pessoalmente pelo [número de segurança](#safety), então é com certeza essa pessoa; um contato só com conversa no Erevos mostra em vez disso um pequeno sinal de conversa, e o cartão dele diz como verificá-lo. Um contato do
  Erevos sem nome próprio recebe o nome do contato vinculado a ele, quando são vinculados ou quando o cartão desse
  contato abre; um nome que você deu a ele no Erevos fica, e um que você esvaziou volta do contato nesse momento. Nas
  conversas ocultas, estes são os próprios contatos das conversas ocultas, e a conversa deles abre ali.
- **Histórico:** o cartão de um contato lista {~as últimas chamadas dele no registro de chamadas do celular, os SMS e |}as
  mensagens dele no Erevos, os mais novos primeiro; toque num para {~retornar a ligação, escrever um SMS ou |}abrir a
  conversa.{~ As chamadas aparecem depois que você deixa o Erevos ler o registro de chamadas (**Mostrar chamadas**). O
  Erevos só os lê para mostrá-los, e não guarda cópia.}
- **Outros apps:** o **Adicionar aos contatos** de outro app (um número no app de telefone, um e-mail no app de
  e-mail) pode abrir no Erevos: um contato novo com o que aquele app deu, ou a lista para tocar no contato a que
  acrescentá-lo. Um app que mostra ou altera um contato também pode abri-lo no Erevos, atrás do bloqueio do Erevos. O
  Android pergunta que app usar; escolha o Erevos. Um app que pede para você escolher um contato, ou um número, e-mail
  ou endereço, recebe só o que você tocar, dos contatos do celular: os guardados só no Erevos nunca aparecem ali.
- **Apagar** tira o contato do celular, de todas as contas em que ele está guardado; um guardado só no Erevos, do
  Erevos.
- **Grupos:** **Grupos** no menu de Contatos (os três pontos) lista os próprios grupos do Android, como Família ou
  Trabalho, com quantos há em cada um, e cria novos. Abra um para **Adicionar contatos**, tirar um com **×**,
  **Renomear** o grupo ou **Apagar grupo** (os contatos dele ficam). Num contato, **Escolher grupos** o põe em grupos
  ou o tira deles. Os chips abaixo da busca mostram os contatos de um grupo. Um grupo fica guardado numa conta, como
  os contatos dele: um contato só entra nele se também estiver guardado nessa conta.

## Bloqueio com senha {#lock}

Em **Configurações** → **Privacidade e segurança** → **Bloqueio e segunda senha**, **Bloquear ao abrir o Erevos** tem
duas opções: **Sem bloqueio** e **Senha**.

1. Toque em **Senha**, digite-a duas vezes (pelo menos 4 caracteres) e toque em **Salvar**.
2. A partir daí o Erevos a pede toda vez que abre, e de novo depois de 30 segundos em segundo plano. No Android, assim que o Erevos vai para segundo plano, o celular cobre as telas dele com uma capa lisa da cor do fundo delas: voltando dentro dos 30 segundos, a capa some antes que algo apareça; voltando depois, ela fica até a tela da senha aparecer, então nada do espaço aparece antes da senha. Os 30 segundos são contados num relógio que mudar a hora do celular não mexe. Você pode mudar os 30 segundos no mesmo lugar, em «Bloquear de novo depois de»: na hora, 30 segundos, 1 minuto ou 5 minutos, para o celular todo; a cobertura{~, a Coleção} e os nomes dos contatos seguem o tempo escolhido ali. O PIN próprio de uma conversa e as conversas ocultas mantêm seus 30 segundos. Com **Na hora**, escolher uma foto ou um arquivo pelo Erevos ainda te dá os 30 segundos, e uma janela sobre o Erevos, como quando o Android pede uma permissão, não bloqueia nada.
3. **Alterar senha** a muda, e **Bloquear agora** bloqueia o Erevos na hora: no Android a tela dele é coberta no mesmo instante.

- **Uma frase, não um PIN curto:** o que confere a senha fica guardado no cofre de chaves do telefone, então uma cópia
  do armazenamento não basta para testar senhas. Mas quem quebrar a segurança do próprio telefone, como fazem
  ferramentas forenses em alguns telefones, poderia testar em computadores próprios, e um PIN de 6 dígitos, um milhão
  de combinações, cai em dias. Uma frase de 4 ou 5 palavras não. Abaixo de uma senha nova curta, ou de um PIN de
  conversas ocultas, o Erevos avisa, e só a aceita depois de **Usar mesmo assim**. Quem tiver uma cópia de segurança e
  a sua senha pode fazer as mesmas tentativas nela: aí um PIN curto é mais fraco.
- **Bloqueado, ainda recebendo:** quando o Erevos bloqueia, a tela da senha vem para a frente do espaço aberto, que
  continua por trás dela: mensagens e chamadas ainda chegam, com os avisos delas, e uma chamada aparece sobre a tela
  da senha. As telas dele fecham, as conversas ocultas também, e a tela de chamada não mostra mais os nomes dos
  contatos dele. A senha dele o abre de novo; a senha de outro espaço o fecha antes, sem nada dele guardado na
  memória.
- [~] **Só os SMS:** com o Erevos bloqueado, o ícone de SMS, o botão **SMS** do widget e o aviso de um SMS novo ainda pedem
  a senha, mas depois abrem só os SMS: a lista das conversas de SMS do celular, cada uma em uma linha própria, as
  próprias conversas, **Arquivadas**, **Spam** e **Lixeira**, e **Novo SMS**. Nada mais do espaço aparece. Qualquer
  outra coisa, um contato, uma conversa, **Configurações**, o ícone do próprio Erevos ou o cadeado laranja **Desbloquear
  tudo** no topo, pede a senha de novo e depois abre todo o espaço. Assim um código que chegou por SMS pode ser lido com
  alguém ao lado, e o resto do Erevos continua fechado.
- **Só os Contatos:** do mesmo jeito, o ícone de Contatos, o botão **Contatos** do widget e o aviso de um aniversário
  pedem a senha, e depois abrem só os contatos: a lista deles, o cartão de um contato (sem suas conversas e chamadas
  com ele), **Editar**, grupos, duplicados, o chip e a importação. **Ligar** ainda abre o discador do celular. Uma
  conversa{~, um SMS|}, **Configurações** ou o cadeado laranja **Desbloquear tudo** no topo pede a senha de novo e depois
  abre todo o espaço. Outro ícone, o widget ou um aviso, com {~só os SMS ou |}só os Contatos abertos, pede a senha como
  quando o Erevos está bloqueado e depois abre o que indica: o ícone de Contatos só os contatos, {~o ícone de SMS só os
  SMS, |}o ícone do próprio Erevos todo o espaço.

- **Ver o que você digita:** cada campo de senha, PIN ou token, aqui e em todo o Erevos, tem um olho no fim: toque
  nele para ver o que você digita, e de novo para esconder. Ele volta a ficar escondido cada vez que o campo aparece
  de novo, e no Android o teclado é instruído a não aprendê-lo.
- **Senhas erradas:** depois de 5 tentativas erradas, cada nova faz você esperar, 30 segundos no início e o dobro a
  cada vez, até uma hora. A contagem sobrevive a um reinício. A espera segue o relógio próprio do celular desde que
  ele ligou, que ninguém pode ajustar, então adiantar a data e a hora não a encerra; se o celular for desligado e
  ligado durante uma espera, ele a espera de novo desde o começo, pois o tempo já esperado não pode ser conhecido. No
  app web e num computador ela funciona do mesmo jeito enquanto o Erevos continua aberto, e recomeça do começo quando
  o Erevos abre de novo. Uma senha certa encerra a espera, mas não apaga as tentativas erradas anteriores: elas são esquecidas uma a uma, uma para cada hora sem outra tentativa errada. Depois que o celular foi desligado e ligado, para isso só conta o tempo em que ele está ligado desde então; no app web e num computador, a data e a hora entre duas aberturas.
- **Padrão:** ao lado de **Senha** na tela de bloqueio. Ative-o aqui, em **Padrão**, com a sua senha, e desenhe um
  duas vezes: ele abre este espaço, também quando o Erevos se bloqueou sozinho. Outro, definido dentro das conversas
  ocultas, abre só essas (veja [Conversas ocultas](#hidden)): cada um abre o que é seu, no mesmo campo, e sem nenhum
  definido nada abre. Depois que o Erevos ou o celular inicia, primeiro vem uma vez a senha ou a impressão digital.
  Quem vir você desenhar, ou ler as marcas no vidro, pode abrir o Erevos: onde isso for demais, deixe-o desativado.
  Tirar o bloqueio tira também o padrão, e os backups o deixam de fora.
- **O que é selado:** os contatos de cada espaço, as chaves das conversas dele, as mensagens, as configurações do
  servidor e a aparência dele ficam no celular selados com uma chave que só a senha dele abre. Se o celular não dá mais ao Erevos as chaves que ele guardava no armazenamento de chaves do celular, como pode acontecer depois de uma atualização do sistema, o Erevos não começa como novo sozinho: diz **O Erevos não consegue ler as suas chaves**, não grava nada, e **Prosseguir** leva à configuração, onde um backup pode ser restaurado.
- **A lista na hora:** a tela inicial guarda uma cópia selada das primeiras linhas dela, para que a lista apareça
  assim que o espaço abre e depois se atualize. Ela tem sempre o mesmo tamanho, então não diz a ninguém quantas
  conversas há nem quais espaços são usados, e nunca guarda o que uma mensagem temporária dizia.

**Por quê:** cada senha testada custa tempo e muita memória de propósito (PBKDF2, depois Argon2id), para que quem copia
o que o celular guarda não possa testar senhas rápido; e alguém com o celular na mão espera mais depois de cada
tentativa errada. A contagem é uma só para o celular inteiro, mantida entre reinícios, pois a tela da senha vem antes
de qualquer espaço abrir, e a espera é medida onde mexer no relógio não pode encurtá-la.

> Não há como recuperar uma senha esquecida: nada é guardado que possa abrir os dados sem ela. Só uma impressão
> digital ou rosto, enquanto estiver ativada, ainda abre o primeiro espaço (veja abaixo).

### Rastreamento nos links

Em **Ajustes** → **Privacidade e segurança** → **Rastreamento nos links** os links perdem, antes de abrir e antes de
uma mensagem com eles ser enviada, o que só registra onde foram tocados ou compartilhados: utm_…, fbclid, gclid e
parecidos, e alguns que rastreiam só em certos sites (o si do YouTube, por exemplo). A página é a mesma sem eles, e
nada mais de um link muda. Fica ligado a menos que você desligue, para o telefone inteiro; desligado, os links abrem e
são enviados como foram escritos.

### Como quem gerencia o servidor me vê

Em **Ajustes** → **Privacidade e segurança** → **Como quem gerencia o servidor me vê** você pode dar a este celular algumas palavras, como *Meu Pixel*, para quem gerencia um servidor que você usa, para distinguir seu celular dos outros. Fica vazio se você não escrever; **Pôr o modelo do celular** preenche o modelo, que você ainda pode mudar. Só estas palavras vão, só quando o celular pega o próximo lugar num servidor (por convite, login ou lugar aberto), e o servidor guarda delas só letras, números, espaços e , . -, ao lado desse lugar. Nada vai sozinho: nem seu nome, nem o modelo do celular. Cada espaço tem as suas: outro espaço nunca as envia com os seus lugares. Dê a cada espaço palavras diferentes: o mesmo modelo em dois espaços sugere a um servidor que são um só celular.

### Capturas de tela

Em **Ajustes** → **Privacidade e segurança** → **Capturas de tela** (Android) você escolhe quando o Erevos fica fora
de capturas de tela, gravações de tela e dos apps recentes, onde sua última tela aparece então em branco:

- **Desativado:** as capturas funcionam em todo lugar.
- **Com bloqueio por senha** (como antes): num espaço com o bloqueio por senha ativo, e nas conversas ocultas de qualquer espaço.
- **Sempre:** todas as telas do Erevos, em todos os espaços, a partir da tela da senha, as chamadas também.

Seja qual for a escolha, uma conversa com **Bloquear capturas de tela** e uma foto para ver uma vez ficam de fora. A tela de chamadas do próprio telefone também segue o ajuste{+, assim como a de uma chamada pelo Matrix}. O ajuste é do telefone, o
mesmo em todos os espaços. No computador e no app web ele não existe.

**Por quê:** sem ele, a última tela do Erevos fica como imagem nos apps recentes até o Erevos abrir de novo, e quem
segurar por um momento o telefone desbloqueado vê ali suas conversas. O ajuste é o mesmo em todos os espaços para não
dizer nada sobre qual espaço abriu.

**Apps que leem a tela** (Android), em **Privacidade e segurança**: um app com a permissão de Acessibilidade do Android
pode ler o que está aberto na tela, em qualquer app, e nenhuma criptografia o impede. O Erevos mostra os que têm a permissão, avisa de um novo
e, com **Manter o Erevos longe deles**, só se deixa ler pelos que dizem ajudar pessoas com deficiência.

**No Windows** a mesma página pode esconder a janela do Erevos de capturas, gravações e de uma tela compartilhada. Um programa que já está no computador
ainda pode lê-la de outras formas.

### Impressão digital ou rosto

No Android 11 e posteriores, com uma impressão digital ou um rosto configurados nas configurações do celular, o Erevos
também pode abrir com eles. Fica desativado a menos que você o ative.

1. Com o bloqueio com senha ativado, em **Impressão digital ou rosto**, toque em **Ativar**.
2. Digite a senha do espaço em que você está, toque em **Ativar** e toque no sensor (ou olhe para o celular).
3. A partir daí a tela da senha tem um botão **Impressão digital ou rosto**. A senha também sempre funciona, e
   **Desativar** desativa isso. O botão já está lá assim que a tela da senha aparece.

- **Só o espaço da primeira senha:** uma impressão digital nunca abre o espaço de uma segunda senha, nem as conversas
  ocultas. Ativada no espaço que uma segunda senha abre, ela não abre nada: na primeira vez que é testada ela se
  desativa sozinha, e a senha abre o Erevos. A configuração parece igual em todos os espaços.
- **Sob pressão:** alguém que segure você pode pressionar o seu dedo no celular, ou segurá-lo diante do seu rosto. Se
  isso puder acontecer, mantenha-a desativada: então a pessoa precisa de uma senha, e você pode dar a segunda.
- **Como é guardada:** a chave do primeiro espaço é selada por uma chave no hardware seguro do celular (o Android
  Keystore) que só funciona logo depois de uma verificação forte de impressão digital ou rosto, uma vez para cada uso.
  Essa chave fica guardada na área segura do celular, não no chip de segurança separado dele, se houver um, para que o
  Android peça o dedo ou o rosto na hora: o chip começa cada uso com um instante de atraso, e o dedo ou o rosto é
  verificado na área segura de qualquer modo. Uma chave que um Erevos mais antigo fez pode ainda estar no chip:
  desative este desbloqueio e ative-o de novo uma vez, para ter uma chave nova. Adicionar ou remover uma impressão
  digital ou um rosto faz o Android descartar essa chave: ela fica então desativada, e você a ativa de novo. Uma chave
  que para de funcionar de outro jeito também leva à desativação, depois de três tentativas seguidas em que não pôde
  ser usada. Se só o celular não respondeu daquela vez, ele continua ativado e a senha é pedida desta vez. O motivo de ter desativado fica no **Registro para testes**. Nada sai do celular.
- **Quando a opção não aparece:** se o celular não oferece ao Erevos impressão digital nem rosto, a tela da senha (se você
  tinha ativado) e **Impressão digital ou rosto** no bloqueio dizem por quê: nada está configurado, falta uma atualização
  de segurança, ou o celular não deixa os apps usarem agora. Se as configurações dele já permitem, desative ali e ative
  de novo. O Erevos não desativa nada por isso, e o botão volta assim que o celular oferecer. Se nesse meio-tempo você
  adicionou ou removeu uma impressão digital ou um rosto, ative outra vez.
- **Quando o telefone recusa a chave:** a chave já não pede também que o telefone esteja
  desbloqueado: em alguns telefones o Keystore achava o telefone bloqueado enquanto estava aberto, e recusava logo até
  uma chave nova. Se o Erevos continuar a dizer que o telefone não o deixou usar a chave, abra com a sua senha e
  desligue e volte a ligar uma vez o desbloqueio com impressão digital ou rosto: a chave nova é feita sem essa regra. Até lá, reiniciar o telefone resolve por algum tempo. Quando o telefone recusa uma chave feita antes, como depois do Smart Lock, o Erevos propõe **Renovar a chave** depois da tua palavra-passe: um toque, o telefone pede a impressão digital ou o rosto uma ou duas vezes, e a chave nova funciona sempre; o que ela abre fica igual.
- **Que rosto:** um rosto só conta onde o Android classifica o desbloqueio facial dele como forte, como no Pixel 8 e
  posteriores; nos outros, é a impressão digital.
- **As senhas erradas** são contadas como antes: uma impressão digital não muda a contagem.
- **Não num computador nem na web:** só é oferecido no Android. Desativar o bloqueio também o desativa.

**Por quê:** um dedo é mais fácil de forçar do que uma senha, e qualquer pessoa cujo dedo ou rosto o celular conheça
poderia usá-lo, por isso ela nunca abre o espaço de uma segunda senha nem as conversas ocultas. Ativada em outro
espaço, ela guarda uma chave que não abre nada, no mesmo formato, para que o que está guardado não mostre em que
espaço ela foi ativada.

## Segunda senha {#second}

Se alguém forçar você a abrir o Erevos, digite a segunda senha em vez da sua. Ela abre um Erevos separado e vazio,
com os próprios contatos, servidor e aparência. As suas conversas reais ficam escondidas, e nada no app mostra que elas
existem.

1. Com o bloqueio com senha ativado, toque em **Definir segunda senha**.
2. Digite-a duas vezes e toque em **Salvar**. Ela tem de ser diferente da sua própria senha.

- **A aparência:** o segundo espaço começa com a aparência do espaço em que foi definido, para não chamar atenção.
- **Uma de cada vez:** definir uma segunda senha de novo substitui a anterior. **Remover a segunda senha** a remove.
- **Pela busca:** num espaço aberto, digite a senha de outro espaço em **Buscar conversas** e toque em Enter: o espaço
  aberto se fecha, sem que nada dele fique, e o outro se abre, como com **Bloquear agora** e a senha dele. Leva o
  mesmo tempo seja o que for digitado, então o tempo não mostra se existe outro espaço. Uma senha errada, ou a do
  espaço aberto, é só uma busca; a senha de pânico funciona só na tela da senha.
- **Mover uma conversa para lá:** nos **Detalhes** de uma conversa, toque em **Mover para outro espaço**, digite a senha
  do outro espaço e toque em **Mover**. A conversa vai para lá com as mensagens, o nome, a imagem e a aparência dela, e
  as conversas importadas nela, criptografada com a chave desse espaço, e esse espaço continua fechado. O número de
  segurança continua o mesmo, e o celular da pessoa é avisado na hora para escrever para lá a partir de agora. A opção
  aparece em todo espaço, e a senha é testada como na busca: uma errada, ou a do espaço aberto, não move nada. Uma
  conversa com alguém com quem o outro espaço já tem uma conversa própria fica onde está. Quem ler o outro espaço com
  uma ferramenta forense poderia perceber que a conversa veio de outro lugar: o contato dela ainda a conhece pela chave
  deste espaço.
  Se esse espaço ainda não tem servidor, o Erevos oferece o deste espaço: **Mover com o servidor deste espaço** move a
  conversa e dá a esse espaço este servidor para manter, e o servidor pode então saber que os dois espaços estão num mesmo
  telefone.
- **Discrição:** por privacidade, o app nunca mostra se há uma segunda senha definida. No app web com as notificações
  com o app fechado ativadas, o número no ícone do Erevos fica enquanto o Erevos está fechado: se não bater com o
  espaço que você abre, pode denunciar outro (**Número no ícone** o desliga).{~ No Android, o que a câmera capturou
  com o Erevos bloqueado também pode denunciar outro espaço enquanto espera pelo dele: veja **Câmera antes da senha**
  em [Coleção](#collection).}

## Encha o segundo espaço {#second-fill}

Um espaço que abre com a segunda senha e não tem nada pode parecer que existe só para ser mostrado. Alguns minutos o
fazem parecer usado:

1. **Pessoas:** adicione alguns contatos reais com quem você não se importa de ser visto, e escreva para eles de vez em
   quando: uma conversa sem mensagens, ou com todas de um só dia, chama a atenção.
2. **A aparência:** mude um pouco, como qualquer pessoa faz: o papel de parede, as cores, o seu nome.
3. **Um servidor:** dê a ele um próprio, como ao primeiro espaço{~, e coloque algumas fotos na Coleção dele}.
4. **Use-o:** abra de vez em quando, para que as mensagens mais novas não sejam todas antigas.

- **Nada que aponte para o outro:** não os mesmos contatos, nenhuma conversa que fale de outro espaço, nenhuma senha
  escrita nele.
- **Mover uma conversa para lá** (veja [Segunda senha](#second)) o enche na hora, com o que isso diz a uma ferramenta
  forense.

**Por quê:** quem te obriga a abrir o Erevos e o encontra vazio pode não acreditar; um que parece vivido, sim.

## Conversas ocultas {#hidden}

Cada espaço tem 4 posições para conversas ocultas, cada uma aberta só com o próprio PIN, e elas nunca aparecem entre
as suas outras conversas. Não há botão para elas em lugar nenhum. Cada posição pode guardar uma conversa ou várias,
então 2 espaços têm 8 posições.

**Por quê:** cada posição já tem um PIN próprio, então uma conversa sozinha numa posição tem uma chave própria, e uma
posição também pode guardar várias conversas sob um PIN. O número de posições é fixo por dois motivos:

- **Para que nada apareça.** As 4 posições existem desde a primeira vez que o app abre, preenchidas com dados
  aleatórios enquanto não usadas. Quem obrigar você a abrir o celular, ou copiar o que ele guarda, não consegue saber
  se você tem conversas ocultas, nem quantas. Com uma chave para cada conversa, os arquivos selados cresceriam a cada
  nova conversa oculta, e revelariam quantas há.
- **Para que continue rápido.** Um PIN digitado na busca é testado em cada posição, e cada teste é lento de propósito
  (Argon2id, que usa muita memória e tempo, para que os PINs não possam ser adivinhados rápido). Com 4 posições,
  abrir continua curto e sempre leva o mesmo tempo, então o tempo também não diz quantas estão em uso.

O número pode ser aumentado depois sem perder nada, ao custo de abrir um pouco mais devagar; diminuí-lo apagaria o que
as posições retiradas guardam.

1. Comece uma posição de uma de duas formas: em **Configurações** → **Privacidade e segurança** → **Conversas
   ocultas**, escolha de **Posição 1** a **Posição 4**, toque em **Definir PIN das conversas ocultas**, digite-o duas
   vezes e toque em **Salvar**; ou abra os **Detalhes** de uma conversa, toque em **Mover para conversas ocultas**,
   digite um PIN de 6 caracteres ou mais (um PIN novo precisa de seis; um definido antes continua abrindo), toque em **Novas conversas ocultas**, escolha uma posição, e depois **Criar
   e mover**. Lembre-se de quais posições você usa: por privacidade, o Erevos não consegue saber quais estão livres.
2. Para abri-las, digite o PIN em **Buscar conversas** na tela inicial e pressione Enter (a tecla de busca do
   teclado). Ou segure **Adicionar um contato** por um instante: abre-se um campo para o PIN, com uma vibração curta no Android, o mesmo em todos os espaços;
   digite-o e toque em **Abrir**. Abre só a posição com esse PIN. Um PIN errado é só uma busca, ou só fecha o campo:
   nada acontece.
3. Elas abrem com o título **Conversas ocultas**, com **Contatos** e **Alterar PIN** no topo, e listam as conversas e
   os grupos delas como a tela inicial lista os seus: os mais novos primeiro, cada um com o que foi dito por último,
   quando, e quantas não foram lidas. Toque numa para abri-la. A seta de voltar as fecha.
4. Para mover outra conversa para uma posição, abra os **Detalhes** dela, toque em **Mover para conversas ocultas**,
   digite o PIN daquela posição e toque em **Mover**. A conversa sai da sua lista com as mensagens, o nome, a imagem e
   a aparência dela, e as conversas importadas nela, e o número de segurança dela continua o mesmo. O celular da
   pessoa é avisado na hora para escrever para as conversas ocultas a partir de agora; uma mensagem que ela envie
   nesse exato momento pode não chegar.
5. Para mover uma conversa de volta para as conversas do espaço, abra-a nas conversas ocultas, depois os **Detalhes**
   dela, toque em **Voltar para minhas conversas** e em **Mover**. Ela vai com as mensagens, o nome, a imagem, a
   aparência e as conversas importadas dela, e o celular da pessoa é avisado de onde escrever.

- **Uma conversa, onde quer que esteja:** uma conversa movida para as conversas ocultas continua sendo a única conversa que você tem com eles, com a mesma chave. Se você os adicionar de novo às suas conversas, eles escrevem só lá, e a conversa oculta não recebe mais nada deles; se você a trouxer de volta enquanto já tem uma conversa com eles lá, as duas viram uma, e o Erevos pergunta antes. Para uma conversa oculta separada da outra, adicione-os de dentro das conversas ocultas: ela tem chave própria. Nos grupos em que vocês estão juntos então, eles aparecem pelo nome que usam no grupo e não são sugeridos como contato: a linha deles parece a de um membro abaixo do qual você tocou **Não precisa**.
- **Servidor, Nostr e celulares por perto:** as conversas ocultas têm a própria fila no servidor e as próprias chaves.
  Enquanto estão abertas, ou recebem fechadas, também chegam ao celular de um contato por perto, como suas outras
  conversas (veja [Conversar com um celular por perto](#nearby)), mas outros celulares nunca as levam, e elas nunca vão
  por LoRa{~ nem por SMS}. Sem servidor, o link de contato delas diz onde elas leem no Nostr, com uma chave só daquela
  posição, e os textos vão para lá, como de um celular sem servidor; fotos, mensagens de voz, chamadas e grupos precisam
  de um servidor. Enquanto elas estão fechadas, as mensagens delas esperam no servidor, ou no Nostr por dois dias, a menos
  que **Receber quando fechadas** esteja ativado.
- **Receber quando fechadas:** um interruptor no topo de cada posição. Ativado, as conversas ocultas dela recebem
  como as suas outras conversas enquanto o espaço está aberto, seja qual for a tela e com o Erevos em segundo plano:
  os contatos delas veem na hora que uma mensagem chegou, um aviso diz só "New message", no Android uma chamada toca
  com "Incoming call" e sem nome (na tela da chamada, **Atender** atende sem PIN, numa tela sem nome nem rosto, e as conversas ocultas continuam fechadas{+ (uma chamada do Matrix pede antes o PIN, porque a tela dela mostra nomes)}; o pequeno sinal, o PIN e **Conectar** as abrem e atendem ali), e um lembrete da Conversa comigo delas mostra um aviso que diz só **Reminder**. O que chega a elas pelo
  Nostr também é lido então{+, e as contas Matrix, XMPP e Nostr próprias delas continuam conectadas (veja abaixo)}. Uma
  chamada que terminou antes de você abri-las, ou que tocou tempo demais, aparece como perdida. Nada delas aparece em
  lugar nenhum até o PIN abri-las. Uma posição nova começa com isso ativado; as posições definidas antes ficam como
  estavam até você ativar. Para isso, a chave da posição fica guardada criptografada com o espaço, entre uma chave
  aleatória para cada outra posição, para que abrir o espaço não mostre quais posições recebem, ou estão definidas. Mas
  quem abrir o espaço e copiar o que o celular guarda poderia abrir essa posição também, sem PIN: o PIN então as mantém
  fora da vista de quem estiver com o celular, não de uma ferramenta forense. Desativado, a chave delas fica só atrás do
  PIN, e as mensagens delas esperam no servidor até você abri-las. Os backups guardam o interruptor.
- **Ponto para não lidas:** com **Receber quando fechadas** ligado, um interruptor logo abaixo (desligado, a menos que
  você o ligue). Ligado, enquanto uma das conversas ou grupos do lugar tiver uma mensagem não lida{+, ou uma das suas
  próprias conversas de Matrix, XMPP ou Nostr tiver tido uma desde a última vez que você o abriu}, um pequeno ponto
  aparece na lupa de **Buscar conversas** na tela inicial: nunca quantas, nem onde. Some assim que você as lê. Quem vê
  as conversas do espaço também o vê, e pode suspeitar que há conversas ocultas. Os lugares que só têm **Avisar quando
  chega uma mensagem** não têm ponto: o interruptor teria de ficar onde o espaço pode lê-lo.
- **Luz ou ponto na tela de bloqueio:** com **Receber quando fechadas** e o bloqueio por senha ligados, mais dois
  interruptores, cada um desligado a menos que você o ligue, dizem na tela de bloqueio que uma das conversas ou grupos
  do lugar tem uma mensagem não lida. **Luz na tela de bloqueio** muda a cor da luz atrás do logo e faz com que ela
  venha da direita: um estranho não vê nada de estranho, mas quem conhece bem o Erevos pode adivinhar. **Ponto na tela
  de bloqueio** mostra um pequeno ponto ao lado de **Padrão**, à vista de quem olhar para o celular bloqueado. Nenhum
  diz quantas, nem onde, e os dois somem assim que você as lê. Um leitor de tela diz o ponto, não a luz. Depois que o
  Erevos ou o celular inicia, eles não mostram nada até você abrir o Erevos uma vez com a senha.
- **Elas fecham sozinhas** depois que o Erevos fica em segundo plano por mais de 30 segundos, como o PIN próprio de
  uma conversa bloqueia de novo, mas não durante uma chamada, nem enquanto você escolhe uma foto ou um arquivo para
  elas ou tira uma foto.
- **Enquanto estão abertas,** uma mensagem que chega toca o som de mensagens novas, como nas suas outras conversas.
  Com o Erevos em segundo plano antes de elas fecharem, um aviso diz "New message" só se **Receber quando fechadas**
  ou **Avisar quando chega uma mensagem** estiver ativado para aquela posição.
- **Como as suas outras conversas:** o que não pode ir agora aguarda, marcado **Aguardando**, só pelo servidor delas, ou
  pelo Nostr sem servidor (veja **Aguardando** em [Conversar por um servidor](#relay)), **Enviar mais tarde** funciona como
  ali, e uma conversa exportada de outro app pode ser importada nos detalhes de uma conversa oculta (veja
  [Conversas importadas](#import)). Um contato também pode ser adicionado ali a partir de uma foto do código QR dele,
  tirada ou escolhida enquanto elas continuam abertas. Cada posição tem a sua própria **Conversa comigo**, a primeira
  na lista dela (veja **Conversa comigo e lembretes** em [Primeiros passos](#start)).
- **Grupos:** **Novo grupo**, abaixo da lista delas, cria um grupo com os contatos delas, como na tela inicial (veja
  [Conversas em grupo](#groups)), e ele aparece na lista delas entre as conversas delas. Os membros dele são só
  contatos daquela posição, e um que você adiciona como contato a partir dele vira contato daquela posição. O que se
  escreve nele passa só pelo servidor da posição, para uma fila própria ali, nunca para um celular por perto; enquanto a
  posição está fechada ele só é lido com **Receber quando fechadas** ativado, e **Avisar quando chega uma mensagem**
  não o conta. As chamadas dele só tocam enquanto as conversas ocultas estão abertas: uma iniciada enquanto estão
  fechadas aparece como perdida. Um grupo ali não tem PIN próprio, e nenhum é público.
- [+] **Matrix, XMPP e Nostr:** abaixo da lista delas, **Matrix**, **XMPP** e **Nostr** abrem as telas dessas redes (veja
  [Matrix](#matrix), [XMPP](#xmpp) e [Conversas com outros apps Nostr](#nostr-chats)) para contas próprias das conversas
  ocultas, separadas das do espaço: uma conta Matrix e uma XMPP para entrar, e uma chave Nostr. As sessões e a chave
  ficam guardadas criptografadas com a chave das conversas ocultas, e nada delas aparece fora das conversas ocultas: as
  conversas delas ficam só na lista das conversas ocultas, e não somam ao número no ícone do Erevos nem à lista da tela
  inicial. As contas se conectam enquanto as conversas ocultas estão abertas, e também enquanto estão fechadas se
  **Receber quando fechadas** estiver ativado, como as próprias conversas ocultas recebem: então uma mensagem ali mostra
  um aviso que diz só "New message", e no Android uma chamada Matrix ou XMPP toca com "Incoming call" e sem nome, e é
  atendida com o PIN como as outras chamadas delas; uma não atendida a tempo aparece como perdida, e também uma chamada
  de grupo XMPP que chega enquanto elas estão fechadas. Desativado, as contas se conectam só enquanto as conversas
  ocultas estão abertas, e, fechadas, nada chega. As conversas delas ligam como as do espaço, pela conta própria das
  conversas ocultas; uma chamada para ela, enquanto as conversas ocultas estão abertas, toca
  com o toque do telefone, ou com o próprio da conversa, e
  elas ficam abertas até a chamada acabar. Uma conta Matrix delas não tem **Avisar quando chega mensagem**.
- **Dispositivos conectados:** abaixo da lista delas, **Dispositivos conectados** conecta estas conversas ocultas por
  conta própria à mesma posição num computador ou num navegador, de dentro, à parte do espaço e dos dispositivos
  conectados dele: as conversas, mensagens e contas próprias delas vão para lá, e nada disso aparece no espaço (veja
  **Conversas ocultas e segundas senhas** em [Dispositivos conectados](#devices)). Sem conexão, ficam só neste
  celular.
- **As prévias de links** têm um interruptor próprio nos detalhes de uma conversa oculta, para todas as conversas
  daquela posição, desativado a menos que você o ative (veja **Prévias de links** em
  [Conversar por um servidor](#relay)).
- **Avisar quando chega uma mensagem** (Android): no topo de uma posição enquanto **Receber quando fechadas** está
  desativado. Ativado, enquanto a posição está fechada um aviso diz só "New message", ou quantas chegaram, como para
  as outras conversas, com o Erevos em segundo plano ou na tela, cada mensagem uma vez, também quando o Erevos foi
  fechado e aberto de novo; o que chegou enquanto a posição estava aberta não gera nenhum depois que ela fecha. Que
  uma mensagem sua chegou a eles ou foi lida, digitando e chaves novas não geram nenhum, nem uma chamada que tocou
  (veja **Tocar as chamadas quando fechadas**); uma que não tocou conta como mensagem. Uma mensagem ou uma exclusão
  que outros celulares com {=Erevos} levaram até o servidor (veja **Levadas por outros celulares** em
  [Conversar com um celular por perto](#nearby)) não consegue dizer o que leva, pois os celulares que a levam não
  podem saber: ela conta como mensagem, então uma exclusão também mostra "New message", e a primeira mensagem de uma
  conversa pode contar como duas; e uma enviada sem som toca como sempre (veja **Enviar sem som**). Precisa de
  **Receber e tocar** e **Avisar quando chega mensagem** em **Em segundo plano**, o que o interruptor avisa quando não
  estão ativados, e de um servidor que espera (de 18 de outubro de 2026 em diante); um de antes de 23 de outubro de 2026
  só consegue dizer que algo espera, então "New message" aparece também para isso, uma vez até você abrir aquela
  posição. Para isso, o espaço guarda uma fila no servidor para cada uma das 4 posições dele, as que não estão em uso
  criadas à toa no mesmo servidor, para que abrir o espaço não mostre nem se há conversas ocultas definidas nem quais,
  desde que elas usem o servidor do espaço; ao servidor só se pergunta quantas mensagens chegaram, já que ele as conta pelo
  byte que cada uma leva (veja o que o servidor vê, acima), nunca as próprias mensagens. Quem vê o aviso e não encontra
  nada novo nas suas conversas pode supor que há mais. Depois que você apaga ou bloqueia alguém na posição, a primeira
  mensagem de alguém novo, pelo link de contato ou pelo código QR da posição, não faz nenhum: ela aparece quando você
  abre a posição. Os backups guardam isso.
- **Tocar as chamadas quando fechadas** (Android): abaixo de **Avisar quando chega uma mensagem**, enquanto **Receber
  quando fechadas** está desativado. Ativado, enquanto a posição está fechada, com o Erevos em segundo plano ou em
  qualquer tela, uma chamada de um dos contatos dela faz o celular tocar e mostrar "Incoming call" sem nome, como faz
  uma chamada das suas outras conversas. Na tela da chamada, toque em **Atender** ou no pequeno sinal, digite o
  PIN e toque em **Conectar** para atender; **Recusar** para o toque. Quem toca em **Atender** sem o PIN não passa do
  campo do PIN. O toque dura
  cerca de 45 segundos. Precisa de **Receber e tocar** em **Em segundo plano**, o que o interruptor avisa quando não
  está ativado, e de um servidor que espera, e usa uma fila no servidor própria para cada uma das 4 posições, as que não
  tocam criadas à toa no mesmo servidor, como no aviso de mensagens acima, para que abrir o espaço não revele nada. Quem
  liga só faz tocar uma fila ali; a própria chamada espera na fila da própria conversa até o PIN abri-la. Um contato
  que você apagou ainda pode fazê-lo tocar, mas a chamada nunca consegue se conectar. Uma chamada feita de um
  computador conectado só toca enquanto as conversas ocultas estão abertas. Os backups guardam
  isso.
- **Pela tela de bloqueio, com um padrão:** com o bloqueio por senha ativo, abra as conversas ocultas e toque no alto
  em **Padrão para a tela de bloqueio**. Desenhe duas vezes um padrão com pelo menos 8 dos 16 pontos: a linha só
  aparece na primeira vez, e um fácil de adivinhar é recusado. A partir daí, na tela de bloqueio toque em **Padrão** e
  desenhe-o: essas conversas ocultas abrem na hora, enquanto o resto do Erevos continua bloqueado, e ao fechá-las a
  tela de bloqueio volta. O PIN delas continua e funciona como antes.
- **O que o padrão mostra:** a aba **Padrão** está na tela de bloqueio de todo Erevos, definido ou não, e não diz nada
  de conversas ocultas. Nenhuma linha segue o dedo, e um padrão incorreto recebe a mesma resposta que um desenhado
  onde não há nenhum. Depois de cinco incorretos, o próximo espera 30 segundos, e cada vez mais, até uma hora; a senha
  funciona enquanto isso.
- **Dois riscos de um padrão:** quem vir você desenhar pode desenhá-lo também, e o dedo deixa no vidro marcas que
  podem entregá-lo: limpe a tela depois. Ele abre estas conversas ocultas sem a sua senha, então não o use onde isso
  for demais. **Remover o padrão**, no mesmo lugar, o tira.
- **Quando o padrão não funciona:** depois que o Erevos ou o celular reinicia, primeiro vem uma vez a senha ou a
  impressão digital. Enquanto só as conversas ocultas estão abertas, para mudar o PIN ou o padrão delas e para mover
  conversas para dentro ou para fora é preciso antes abrir o Erevos com a senha. Os backups deixam o padrão de fora:
  desenhe-o de novo num celular novo. Com um leitor de tela, o mesmo lugar define um PIN de pelo menos 6 caracteres
  para a tela de bloqueio, digitado em **Padrão**. Num navegador ou num computador, os botões **PIN para a tela de
  bloqueio** ali e **PIN** sob os pontos fazem o mesmo.
- **Um PIN novo para uma posição** (em **Conversas ocultas** nas **Configurações**, ou **Novas conversas ocultas**) a
  começa vazia e substitui o que havia nela. Para manter as conversas e mudar só o PIN, abra-as e use **Alterar PIN**
  ali. Cada PIN tem de ser diferente dos outros e da senha que abre o Erevos.
- **PINs errados na busca** são contados separadamente dos da tela de bloqueio: depois de cinco, as buscas param de
  testar por um tempo, em silêncio, e a tela de bloqueio nunca espera por causa deles.
- **Um PIN mantém de fora quem pega o celular,** não quem copia o que ele guarda: com uma ferramenta forense num
  celular desbloqueado ou com root, os PINs podem ser testados sem espera. Cada teste custa Argon2id (muita memória e
  tempo), mas um PIN de 4 dígitos é só 10.000 testes. Se é isso que você teme, use um PIN mais longo, ou algumas
  palavras.
- **Discrição:** todo espaço tem todas as 4 posições desde o início, as não usadas preenchidas com dados aleatórios
  que parecem usados, e a busca testa todas as posições toda vez. Assim nada mostra se há conversas ocultas
  definidas, nem quantas.

### Conversa bloqueada com um PIN {#chat-pin}

Uma conversa ou um grupo pode ter um PIN próprio, à parte das conversas ocultas: fica entre as suas conversas, mas só
abre com o PIN dele.

1. Abra a conversa, toque em **⋮** no topo para os **Detalhes** dela, depois em **Bloquear com um PIN** (num grupo: o
   nome do grupo no topo, depois **Bloquear com um PIN**).
2. Digite duas vezes um PIN de pelo menos 4 caracteres, depois **Bloqueio**.

- **Abrir:** ela pede o PIN. Ela bloqueia de novo assim que você sai dela, abre outra conversa, ou o Erevos fica fora
  da tela por mais de meio minuto (como o bloqueio com senha).
- **Atrás do PIN** nada da conversa aparece: nenhuma das mensagens dela é desenhada até o PIN ser digitado, e com
  vidro, um papel de parede ou a cena própria de um estilo, a tela do PIN fica sobre um fosco denso que não deixa ver
  nada.
- **Na lista** ela mostra o nome com um cadeado e **Bloqueada com um PIN**, nada das mensagens dela, nem na busca, em
  **Mensagens favoritas** ou em **Conversas importadas**. O aviso diz só **New message**, como para toda conversa.
- **PINs errados** são contados no celular, para todas as conversas de uma vez e separadamente dos da tela de
  bloqueio: depois de cinco, a próxima tentativa espera, mais a cada vez.
- **Esqueceu o PIN?** Abaixo do PIN, onde o espaço tem senha, **Esqueceu o PIN?** o remove com a senha que abre o
  espaço. Sem senha, nada pode abri-la de novo: apagar o contato é então a única saída.
- **Para as conversas ocultas:** uma conversa que você move para as conversas ocultas leva o PIN dela junto, que não
  pede nada ali, pois o próprio PIN das conversas ocultas as protege. Movida de volta para as conversas, o mesmo PIN
  volta a pedir.
- **Para removê-lo:** **Detalhes** → **Bloquear com um PIN** de novo, e digite o PIN dela.
- **Só este celular o conhece,** e cada dispositivo conectado tem o seu. Os backups o guardam.
- [~] **Também no {+Matrix, XMPP, Nostr e }SMS:** {+uma conversa do Matrix, XMPP ou Nostr tem **Bloquear com um PIN** no pé, e
  }uma conversa por SMS {-tem **Bloquear com um PIN** }abaixo da linha **SMS comum**, e funciona do mesmo jeito: na lista o nome dela com um cadeado,
  nenhuma mensagem dela na busca, e a senha do espaço tira um PIN esquecido. **Bloquear capturas de tela** fica ao
  lado, só neste celular (Android): os outros não ficam sabendo. As conversas de um lugar oculto não oferecem nenhum
  dos dois, pois o PIN dele as protege e elas ficam fora das capturas
  de tela enquanto **Capturas de tela** estiver ativado.

**Por quê:** algumas conversas devem ficar onde estão, mas não abertas para quem segura o celular por um momento. O
PIN só é guardado como Argon2id dele, para que não possa ser lido do celular, e as tentativas de adivinhar são lentas.
É um bloqueio na tela, não uma chave própria: as mensagens da conversa continuam criptografadas com o resto do espaço,
e quem copiar o que o celular guarda enquanto o espaço está aberto ainda poderia lê-las. Para uma conversa que não
deve nem ser vista, use as conversas ocultas.

## Coleção {#collection}

A Coleção é um lugar criptografado para suas fotos, arquivos e pastas, em cada espaço e em cada lugar oculto, cada um com a sua: a do espaço só abre no espaço, a de um lugar oculto só nesse lugar oculto, e nada no telefone diz que um lugar tem uma. O ícone dela, duas imagens com um minúsculo cadeado, fica na tela inicial à esquerda do cadeado e no alto das conversas de um lugar oculto. É um módulo, no Android, no app para computador, no app web e no Sailfish OS: **Configurações** → **Geral** → **Módulos**.

- **Dentro:** abas no alto: as **Fotos** em uma grade por mês, os **Vídeos**, a **Música**, os **Cartões** (os que você faz e os passes) e os demais **Arquivos** em listas, cada uma com em cima as pastas que têm algo dela (**Arquivos** também as vazias). O **+** tira uma foto com a câmera, que vai direto para cá, e para a galeria ou o Immich só se você ativar isso (abaixo), traz um arquivo dos arquivos do telefone, de até 16 GB, criptografado enquanto é lido, sem cópia antes, ou cria uma pasta nova. Toque e segure para escolher vários, para movê-los, enviá-los ou apagá-los; toque e segure uma pasta para renomeá-la ou apagá-la, o que mantém os arquivos dela.
- **Criptografada:** cada arquivo é criptografado com uma chave própria, em pedaços com nomes aleatórios entre os pedaços das conversas, de modo que nada no telefone distingue um arquivo da Coleção de uma foto de uma conversa. Só o catálogo próprio da Coleção, selado como as conversas, diz qual é qual. A Coleção fica fora das capturas de tela e fecha quando o espaço bloqueia.
- **Pede de novo:** onde o espaço tem senha, a Coleção pede a senha toda vez que abre, e de novo quando o Erevos ficou fora por mais de 30 segundos, antes de mostrar qualquer coisa; impressão digital ou rosto também servem onde desbloqueiam o Erevos. Senhas erradas contam como na tela de bloqueio. A Coleção de um lugar oculto não pede mais nada, porque as conversas ocultas fecham assim que você sai do Erevos.
- **De uma conversa ou de outro app:** toque e segure uma foto ou um arquivo numa conversa e depois **Salvar na Coleção**: ele é copiado para a Coleção do lugar dessa conversa. Pelo Compartilhar de outro app, o **Enviar para** tem a **Coleção** primeiro e pergunta em qual pasta; ele entra como chegou, já criptografado, por isso nunca fica sem criptografia no celular. Pode ter até 16 GB; um maior que 200 MB só pode ir para a Coleção, pois uma conversa aceita no máximo 200 MB.
- **Fora da Coleção:** uma foto abre em tela cheia, para deslizar e dar zoom, com **Enviar para uma conversa**, **Salvar no telefone**, **Informações** e **Apagar**. Salvar no telefone ou abrir um arquivo com outro app o tira sem criptografia, e o Erevos avisa antes. Enviar para uma conversa deixa a cópia da Coleção onde está. Da Coleção de um lugar oculto os arquivos vão só para as conversas e os grupos desse lugar oculto, nunca para os do espaço, e a Coleção do espaço nunca para um lugar oculto. Deslize, ou use as setas, para a foto seguinte ou a anterior; **Apresentação** no topo as mostra uma após a outra, a cada 4 segundos, até um toque.
- **De uma conversa:** **+** sob o campo da mensagem e depois **Coleção** abre a Coleção do lugar dessa conversa: toque nas fotos ou arquivos a enviar e depois em **Enviar**, e eles vão para essa conversa.
- **Backups:** um backup guarda a Coleção com o resto do telefone. **Configurações** → **Dados e dispositivos** → **Coleção**, ou os três pontos dentro da Coleção, podem deixar essa Coleção fora dos backups feitos enquanto ela está aberta: cada Coleção tem a sua escolha.
- **Num servidor WebDAV:** nas definições da Coleção, **Também num servidor WebDAV** copia os ficheiros dessa Coleção tal como estão, ainda cifrados, para uma pasta num servidor que escolhes, Nextcloud, ownCloud ou qualquer um que fale WebDAV: indica o endereço da pasta, um nome de utilizador e, de preferência, uma palavra-passe de aplicação, e toca em **Conectar**; **Testar a ligação** verifica-os primeiro. Cada espaço e cada lugar oculto tem a sua escolha e o seu servidor; primeiro é sugerido o servidor das cópias de segurança. Só vai o que ainda lá não está, uma peça de cada vez, enquanto o lugar está aberto, e retoma onde parou depois de a rede cair; um ficheiro apagado aqui é apagado também lá, com a cópia seguinte. Nada mais na pasta é tocado, nem sequer as peças de ficheiros que este telefone não conhece, como as de outro telefone cuja Coleção, restaurada de uma cópia de segurança deste, se copia para a mesma pasta. Mas um ficheiro apagado num telefone assim sai também do servidor, e de cada telefone que só o tem lá: depois de uma mudança, não apagues nada na Coleção do telefone antigo. O servidor só vê peças com nomes aleatórios, numa subpasta com nome aleatório, e não as pode abrir. Um telemóvel a que falte um ficheiro, como depois de restaurar uma cópia num telemóvel novo, vai buscá-lo lá ao abri-lo, e só guarda peças que abrem com a chave do ficheiro; se o servidor não o tiver inteiro, o Erevos avisa logo e guarda o que veio. O Erevos mostra quanto já chegou, com **Cancelar**: o que chegou fica, e da próxima vez só chega o resto; música, vídeos, PDF e **Abrir com outro app** também o trazem primeiro. Enquanto tudo está copiado, as cópias de segurança feitas com o lugar aberto podem deixar de fora as suas peças, também depois de o Erevos voltar a iniciar, até que um ficheiro seja adicionado ou apagado. Antes de as deixar de fora, cada cópia de segurança pergunta ao servidor, e inclui-as se lhe faltar alguma. Ele tem uma chave **Pelo Tor** própria, desligada a menos que você a ligue: ligada, a cópia vai só pelo Tor, seja qual for a definição de Tor do espaço, então o servidor não vê o seu endereço IP; é mais lento e espera enquanto o Tor inicia. Onde não há Tor, no app de computador e no app web, um servidor com a chave ligada não recebe nada. Por baixo do servidor, uma linha diz quanto dos ficheiros próprios desta Coleção, cifrados, já lá está, e quando a última cópia começou e terminou; as fotos das conversas e as cópias de segurança não contam. Depois de cada cópia, o Erevos volta a listar a pasta, e uma peça que lá não esteja inteira vai de novo na cópia seguinte. Um ficheiro que não está inteiro nem neste telemóvel nem no servidor é indicado pelo nome depois da cópia: só um telemóvel que ainda o tenha o pode enviar de novo para lá, e até lá as cópias de segurança incluem os ficheiros desta Coleção; se nenhum o tiver, apaga-o da Coleção. **Verificar** olha sem mudar nada: cada peça está lá, com o seu tamanho, e 4 delas, escolhidas ao acaso, são descarregadas e abrem com a sua chave, por isso nota-se uma que o servidor tenha mudado ou trocado. **Trazer de volta os arquivos que não estão neste celular** vai buscar logo cada ficheiro que não está inteiro aqui, como depois de restaurar uma cópia num telemóvel novo, com **Cancelar**: o que chegou fica, e o Erevos diz quantos voltaram e quantos nem o servidor tem inteiros.
- **Com Nextcloud, como o do LPHL:** nesse formulário, e em **Adicionar um servidor** dos backups, digite o endereço do seu Nextcloud em **Seu Nextcloud** e toque em **Entrar com Nextcloud**: entre no navegador, como no Fasouli, pelo Authentik ou como ele faz login, e escolha **Conceder acesso**. O Erevos recebe uma senha de app própria e preenche o formulário com a pasta dele nos seus arquivos, **Erevos/Collection** ou **Erevos/Backups**, criada se não existir, ao lado da do Fasouli, que ele nunca lê; depois toque em **Conectar**. Essa senha é revogada em Nextcloud → Configurações → Segurança. A entrada segue a chave **Pelo Tor** do servidor para o qual se entra: ligada, o Erevos pergunta ao seu Nextcloud só pelo Tor, mas a página no navegador em si vai como sempre.
- **Nos seus dispositivos conectados:** nas configurações da Coleção, **Também nos meus dispositivos conectados** envia essa Coleção para os [dispositivos conectados](#devices) do seu espaço ou lugar oculto, e a chave vale para todos. Um arquivo adicionado, renomeado, movido ou apagado em um fica assim em todos. As miniaturas chegam na hora; o arquivo em si chega na hora na mesma Wi-Fi, senão quando você o abre, do servidor WebDAV se a Coleção tiver um, ou pelo servidor até 100 MB. Cada pedaço só é guardado quando abre com a chave do arquivo, e uma transferência interrompida continua do pedaço que faltava. Um arquivo só é apagado em outro lugar quando é apagado em um dos seus dispositivos, nunca porque falta lá. A Coleção de um lugar oculto vai só para os dispositivos conectados desse lugar.
- **Músicas, vídeos e PDFs:** um PDF é lido página por página dentro do Erevos (Android 11 ou mais recente), descriptografado só na memória. Músicas e vídeos tocam direto dos seus pedaços criptografados, nunca de uma cópia: um vídeo em tela cheia (no Android a tela fica acesa enquanto toca), a música com as próximas da pasta, continuando com a tela apagada, com reproduzir, pausar, próximo e anterior na notificação e na tela de bloqueio do telefone, e só isso lá. A lista continua depois que o espaço é bloqueado, a não ser que **Parar a reprodução quando o espaço é bloqueado** esteja ativado nas configurações da Coleção; **Parar** e o botão de pânico a encerram. A notificação mostra só **Reproduzindo**, a não ser que **Mostrar o título na notificação** esteja ativado. **Abrir com outro app** entrega o arquivo enquanto ele é descriptografado, sem cópia no telefone, até você sair da Coleção; o outro app pode guardar uma própria.
- **Passes:** um cartão de embarque, um ingresso ou um cartão de cliente num arquivo .pkpass, como companhias aéreas, casas de eventos e lojas os enviam para a Apple Wallet, abre em **Cartões** como um passe com as cores dele, com o código de barras grande sobre branco para ser lido e os **Detalhes** embaixo; um que expirou, ou que o emissor anulou, diz isso. Um arquivo .pkpasses mostra os passes que contém, e **Guardar cada um como passe próprio** guarda cada um como um arquivo à parte. **Atualizar o passe** pede ao emissor do passe a versão mais nova, como um novo portão ou assento, só pelo Tor, então o emissor vê que o passe pede, não o seu endereço IP; a versão nova toma o lugar da antiga, com o mesmo nome. Se o Tor não chegar lá, ou o servidor do emissor recusar o Tor, **Direto** pede sem o Tor, e o servidor do emissor vê então o seu endereço IP, como qualquer site; enquanto o espaço envia tudo pelo Tor, não há **Direto**. O Erevos mostra um passe como o arquivo dele diz, sem verificar quem o assinou, e o guarda criptografado na Coleção. Um código QR aparece em todo lugar; os outros códigos de barras (Aztec, PDF417, Code 128) no Android, em outros lugares como texto. No Android a tela fica acesa e com o brilho no máximo enquanto o código de barras de um passe aparece, para que um leitor o leia; assim que o passe é fechado, a tela volta a ficar como o telefone a ajusta.
- **Cartões:** a aba **Cartões** guarda os cartões que você faz, como um cartão de cliente, de biblioteca ou um documento de identidade, e os passes acima. O **+** em **Cartões**, ou **Novo cartão** no **+** da Coleção, faz um: dê um nome a ele, e então **Fotografar o código de barras** ou **De uma foto** lê o código de barras no telefone, ou digite o número dele. O tipo do código de barras é achado sozinho (**Automático**: um EAN-13, EAN-8 ou UPC-A quando os dígitos e o dígito de controle dizem isso, senão Code 128) ou você o escolhe; **Sem código de barras** faz um cartão só com um número. No Android, todo tipo que os cartões imprimem é lido e desenhado: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar, ITF, QR, Aztec, Data Matrix e PDF417; uma prévia mostra o código de barras como ele vai ficar. Para guardar os dois lados como um só cartão, como num documento de identidade, numa carteira de habilitação ou num cartão de saúde, adicione fotos da **Frente** e do **Verso**, com a câmera do próprio Erevos, que nenhum outro app vê, ou das suas fotos; um código de barras na foto de um lado também é lido, se ainda não foi dado nenhum número. Uma **Observação** é opcional. Nada é guardado até **Salvar**; as fotos são guardadas menores, em pé, sem onde e quando foram tiradas. Um cartão aberto mostra o nome, o código de barras grande sobre branco com o número embaixo, e depois as fotos; no Android a tela fica ligada e no brilho máximo enquanto ele aparece, como num passe. **Alterar o cartão** o altera. Em **Cartões**, os favoritos vêm primeiro (**Favorito** no menu, os três pontos, de um cartão ou de um passe), depois os mais abertos neste dispositivo, depois os mais novos. Cada cartão tem uma cor e é um **Cartão de sócio**, um **Bilhete** ou um **Documento de identidade**, como você escolhe ao fazê-lo, com o cartão como vai ficar no topo; a linha acima dos cartões mostra só um tipo. A lista é uma pilha, o primeiro cartão aberto e os outros embaixo, e um código de barras só aparece quando você toca no cartão; com **Cartões grandes com o código de barras** nas configurações da Coleção cada um aparece grande com o código, e quem vê a tela vê também os códigos. Um documento de identidade mostra só o fim do número: **Mostrar o número** e um toque em cada foto mostram o resto, cada vez que você o abre. Um cartão é um arquivo da Coleção (.erevoscard), criptografado como todo arquivo dela, e vai nos backups e para os dispositivos conectados como qualquer arquivo. Num computador e num navegador, só um código QR é lido de uma foto e só códigos QR são desenhados; os outros códigos de barras mostram lá o número como texto, e o número deles pode ser digitado.
- **Originais da galeria:** com **Apagar o original da galeria depois de importar** ativado, uma foto ou um vídeo escolhido nos arquivos do telefone é apagado da galeria assim que está na Coleção, depois que o Android pede que você confirme. É preciso Android 11 ou mais recente. Se o Android não disser qual foto da galeria é (como em **Recentes** no seletor de arquivos), o original fica e o Erevos avisa: escolha-a em **Imagens** ou no armazenamento do telefone.
- **Fotos e vídeos:** em **+**, **Câmera** é a do próprio Erevos: fotos e vídeos um depois do outro, com flash e câmera frontal, direto na Coleção, e nenhum outro app os vê, a não ser que você mande cópias para fora (abaixo); uma foto nunca é gravada em lugar nenhum, nem por um instante, e não leva nada além da imagem. Onde o fabricante do telefone os oferece, como num Pixel, **Noite** e **Retrato** ficam ao lado de **Foto**: são do próprio telefone, feitos nele, e nada sai. Um toque foca e acerta a luz ali; dois dedos dão zoom, e os botões acima do obturador vão para a grande angular (**0.5×**), **1×**, **2×** e **5×** onde o telefone os tem. **Fechar**, ou Voltar, logo depois de uma foto ou um vídeo espera que seja guardado e só então fecha a câmera: nada que ainda esteja sendo capturado se perde, e se não puder ser guardado, a câmera fica aberta e diz por quê. Depois de 15 segundos a câmera fecha mesmo assim, e o que ainda está sendo guardado continua sendo guardado. A imagem ocupa a tela toda (a foto ou o vídeo guarda exatamente o que aparece, no formato da tela), e sobre ela ficam botões redondos de vidro: em cima **Fechar**, o flash e **Mais**, que dizem o nome com um toque longo; entre eles, **Tudo criptografado** diz, com um toque, o que acontece com o que você tira. **Mais** tem blocos para a grade, o HDR (**Vídeo HDR** nos vídeos, onde o telefone grava), timer de 3 ou 10 segundos, o **Som do obturador** (silencioso onde a lei permite) e, para vídeos, HD, Full HD ou 4K, e embaixo um controle de **Brilho**; o sol ao lado do quadrado de foco também o ajusta, arrastado para cima ou para baixo. Deslizar ao longo da imagem passa para o modo seguinte. Enquanto um vídeo grava, um relógio aparece em cima e a luz pode ficar ligada. Embaixo à esquerda, **na Coleção** conta o que você acabou de tirar: nunca uma miniatura, para que com o Erevos bloqueado nada apareça antes da senha. **Da galeria** traz muitas fotos e vídeos de uma vez; com **Apagar o original da galeria depois de importar** ligado, o Android pergunta uma só vez por todos. Fotos HEIC e AVIF aparecem em **Fotos** (o Android mostra HEIC a partir do 9 e AVIF a partir do 12); uma que o dispositivo não consegue mostrar oferece **Abrir com outro app**. Embaixo de uma foto, **Editar** gira um quarto de cada vez e corta com uma moldura que você arrasta pelos cantos: ela fica como nova foto, e a original fica como estava. **Informações** diz se uma foto ou um vídeo diz onde foi feito. Uma foto JPEG, PNG, WebP ou GIF salva fora ou aberta com outro app sai sem onde e quando foi tirada nem o telefone, a não ser que **As fotos saem com local e hora** esteja ligado nas configurações da Coleção; um vídeo ou uma foto HEIC sai como está, e o Erevos avisa antes se cita um lugar. A câmera, a galeria e **Editar** estão no Android; no app de computador e no navegador as fotos AVIF também aparecem.
- **Macro, histograma e fotos de outras câmeras:** onde o celular tem uma câmera traseira própria que foca mais perto que a principal, uma tulipa no início dos botões do zoom é o **Macro**: essa câmera, tão perto quanto consegue (não com **Noite** nem **Retrato**); onde não tem, a câmera principal ou a sua grande angular (abaixo de 1×) foca de perto sozinha. **Mais** → **Histograma** mostra no alto o quanto a imagem está clara, escura à esquerda e clara à direita, para que um céu branco demais ou sombras pretas demais apareçam antes de tirar a foto. No Android, enquanto a Coleção está ligada, outro app de câmera (o do próprio telefone, o Open Camera…) pode mostrar com o Erevos o que acabou de tirar: escolha o Erevos quando ele perguntar qual app mostra. O Erevos mostra então só essa foto ou esse vídeo, mesmo com o telefone bloqueado, e nada mais do telefone nem do Erevos. **Guardar no Erevos, criptografado** pede para desbloquear o telefone, tira dela onde foi feita e o telefone (uma foto é desenhada de novo e mantém o seu Ultra HDR no Android 14 e posteriores; a imagem e o som de um vídeo são copiados como estão), criptografa e oferece a Coleção, depois da senha do Erevos se o Erevos estiver bloqueado. Assim que entra, o Android pergunta se deve apagar o original da galeria; se você disser que não, ele fica lá. Algumas câmeras, como a do Google, mostram o que tiraram só com a sua própria galeria. Só fotos JPEG e vídeos chegam assim ao Erevos: as fotos RAW e HEIC ficam na galeria da câmera.
- **Ultra HDR, RAW e Pro:** em **Foto**, **Mais** → **Ultra HDR** (ligado a menos que você o desligue, onde a câmera o gera) guarda em cada foto o quanto as suas partes claras eram realmente claras, para telas que mostram HDR; qualquer outra tela a mostra como sempre. **RAW** (onde a câmera o fornece) guarda cada foto também como o sensor a viu, um arquivo DNG ao lado da foto, criptografado da mesma forma, para um programa de edição de fotos. A câmera só o fornece como arquivo, então o DNG e a sua foto passam por um momento sem criptografia pelo cache do Erevos; o Erevos limpa do DNG o nome do celular, a hora e o lugar. **Pro** (fotos e vídeos, onde a câmera permite) ajusta à mão **Sensibilidade (ISO)**, **Velocidade do obturador** e **Foco** com − e +; um toque num valor o volta ao automático, e o que está ajustado aparece no alto enquanto **Mais** está fechado. RAW e Pro nunca são usados com **Noite**, **Retrato** ou **HDR**, e o Pro desliga cada vez que a câmera fecha. Onde o fabricante não oferece **Noite**, o Erevos tem uma **Noite** própria: cada foto são seis tiradas uma após a outra e juntadas numa só, com menos ruído e as partes escuras um pouco mais claras. Segure o celular parado pelos poucos segundos que leva; o que se mexeu nesse meio tempo aparece como estava na mais nítida das seis. É feita no celular, na memória, sem flash, e nada sai. Onde a câmera tira mais de 16 megapixels, uma foto de **Noite** tem metade da largura e da altura.
- **Na TV:** no Android, uma foto, um vídeo ou uma música aberta na Coleção tem **Na TV** embaixo. **Procurar TVs** encontra as TVs da mesma rede Wi-Fi que reproduzem pela rede (DLNA, como a maioria das smart TVs), sem Google, e a que você toca reproduz, com **Pausar**, **Reproduzir** e **Parar**. A TV recebe o arquivo descriptografado, pela rede Wi-Fi, e a tela avisa antes: quem usa a TV, ou consegue ver essa rede, pode vê-lo. O Erevos o entrega só a essa TV, com um link que ninguém consegue adivinhar, e dá à TV Erevos como título, nunca o nome do arquivo. Para em **Parar**, quando você fecha e quando o Erevos bloqueia. Tocando agora, para uma estação de rádio ou uma música, e um vídeo ou canal de TV tocando também têm **Na TV**, em cima ou embaixo à direita. Uma estação ou canal este telefone busca direto da internet e repassa à TV como um único fluxo simples, que as TVs tocam mesmo sem HLS nem https; a estação vê o endereço IP do Wi-Fi, a TV nunca recebe o link, e uma que toca pelo Tor não é passada. Um vídeo que a TV talvez não toque (HEVC ou HDR, como os telefones gravam, ou que não seja MP4) vira primeiro um MP4 comum no telefone, o que leva um tempo: a tela mostra o quanto falta, com **Cancelar**; enquanto é feita (minutos, para um vídeo longo) o vídeo inteiro fica sem criptografia no cache do próprio Erevos, que nenhum outro app lê, e se o Android fechar o Erevos nesse meio-tempo ele fica lá até o Erevos iniciar de novo; pronta, a cópia é criptografada na hora e apagada quando para. Bloquear o Erevos ou fechar a tela cancela. Tudo vai direto pelo Wi-Fi, não pelo Tor nem pela VPN do Erevos, e o Android pode parar enquanto o Erevos está em segundo plano.
- **Câmera antes da senha:** com o Erevos bloqueado, o ícone da câmera e **Câmera** no ícone do Erevos abrem a câmera na hora, sem senha. O que ela captura, fotos e vídeos, é criptografado ao ser capturado, para o espaço aberto por último, e só aparece depois da senha desse espaço, na Coleção dele; a câmera diz quantas capturou. Nada mais abre dali, nem o que ela acabou de capturar: a câmera bloqueada não guarda nenhuma chave que abra algo, então quem estiver com o celular pode acrescentar ao que espera, sem ver nada disso. O que foi capturado para um espaço nunca aparece em outro, e o que espera não vai em nenhum backup: restaurar um backup o apaga. **Abrir a câmera sem a senha**, nas configurações da Coleção, fica ligado a menos que você o desligue, e é deste celular, o mesmo em todos os espaços; desligado, o ícone da câmera espera a senha. Ligado, pode mostrar que um espaço existe: enquanto algo espera por um espaço, fica no celular como arquivos que outro espaço, uma vez aberto, deixa ali, e quem vir esse outro espaço e ler o celular com uma ferramenta forense os encontra. Onde uma segunda senha precisa passar despercebida, desligue-o. O que ainda espera pelos outros espaços é apagado quando o espaço da primeira senha remove a segunda senha dele ou desativa o bloqueio dele. Funciona depois que um espaço com senha foi aberto no celular. Só no Android.
- **Cópias fora do Erevos:** no Android, as configurações da Coleção têm mais chaves para o que a câmera do Erevos tira, cada uma desligada até você ligá-la. **As fotos e vídeos da câmera vão também para a galeria** põe uma cópia de cada foto e vídeo na galeria do telefone, numa pasta Erevos (Android 10 ou mais recente); uma cópia ainda não gravada, como quando o Erevos foi fechado nesse meio-tempo, é gravada quando o espaço ou lugar oculto abre de novo. **As fotos e vídeos da câmera vão também para o Immich** envia cada um, como está, para o seu próprio servidor Immich (immich.app): informe o endereço dele e uma chave de API criada no Immich só para o Erevos, e toque em **Conectar**. **Fotos e vídeos trazidos vão também para o Immich** faz o mesmo com cada foto e vídeo que entra na Coleção pela galeria, pelos arquivos do telefone ou por outro app. Eles vão um por vez enquanto o espaço ou lugar oculto está aberto, e de novo mais tarde quando o servidor não responde; o cartão diz quantos esperam. Uma linha no topo da Coleção diz quando um não foi, e por quê, ou que eles esperam o Wi-Fi; toque nela para abrir estas configurações. Eles esperam o Wi-Fi, já que um vídeo pode gastar boa parte de um plano de dados, a menos que você ligue **Também com dados móveis**; **Enviar agora** os envia na hora. Com o próprio **Pelo Tor** ligado, ou com o espaço em **INVISIBLE**, tudo o que vai para o Immich passa só pelo Tor, menos a página de entrada no navegador para **Bloqueadas** (abaixo), e um arquivo maior que 64 MB não vai. **Mostrar o Immich na Coleção** adiciona uma aba **Immich** com as fotos e vídeos desse servidor, os mais novos primeiro: são buscados ao aparecer e ficam só na memória, e um vídeo toca a partir do servidor. Acima, **Tudo**, **Álbuns** e **Pastas** escolhem o que aparece: seus álbuns no servidor, incluindo os compartilhados com você, ou as pastas onde estão os arquivos dele, como nas **Pastas** do próprio Immich; **Voltar** sai de novo. A chave de API precisa para isso de **album.read** e **folder.read**, ou de todas as permissões. **Bloqueadas**, no Android, mostra as fotos e vídeos que você bloqueou no Immich: entre com o e-mail e a senha do Immich (**Entrar com e-mail e senha**), ou com **Entrar pelo navegador** na página do Immich (pelo Authentik, ou como seu servidor faz você entrar), e depois digite seu PIN do Immich. Você entra uma vez: a entrada fica guardada para o espaço, criptografada com a chave dele, e daí em diante só o PIN é pedido. O e-mail, a senha e o PIN vão só para o seu servidor, pelo Tor onde tudo do Immich vai pelo Tor; o navegador nunca passa pelo Tor, então ali o Erevos pergunta antes. Para o navegador, seu serviço de entrada precisa permitir o endereço app.erevos:/immich-callback (app.erevos.plus:/immich-callback no Erevos+). O PIN não é guardado; ao sair de **Bloqueadas**, ou quando o espaço trava, elas são bloqueadas de novo na hora, e o Immich também faz isso depois de 15 minutos. **Sair do Immich** encerra a entrada, aqui e no servidor, assim como o botão de pânico; ela aparece entre os dispositivos nas configurações da conta do Immich, onde você também pode removê-la. Não na Coleção de um lugar oculto. O que a câmera tirou antes da senha vai assim que entra na Coleção. Essas cópias não são criptografadas: na galeria qualquer app que possa ver suas fotos as vê, e também todo lugar para onde a galeria as copie, como o Google Fotos; no Immich o servidor e quem o mantém as veem. Na Coleção continuam criptografadas, e apagar uma deixa a outra. Num lugar oculto, cópias fora do Erevos podem mostrar que ele existe.
- **No app para computador:** no Linux, macOS e Windows a Coleção também funciona, com seus arquivos criptografados na pasta do próprio Erevos no computador. O **+** traz um arquivo do computador, criptografado um pedaço por vez; não há câmera. Fotos, textos, PDFs (no visualizador de PDF embutido), músicas e vídeos abrem só na memória do Erevos, nunca como cópia sem criptografia no disco, até 1 GB cada, e músicas e vídeos de qualquer tamanho, lidos um pedaço por vez dos seus pedaços criptografados enquanto tocam; o arquivo fecha, e a música ou um vídeo para, quando o espaço bloqueia ou com o botão de pânico. **Salvar no computador** pergunta antes, como no telefone; **Abrir com outro app** não existe lá.
- **Num navegador e no Sailfish OS:** o app web, também na tela inicial de um iPhone, e o {=Erevos} no Sailfish OS têm a Coleção também. O **+** traz um arquivo com o seletor do próprio navegador, lido e criptografado um pedaço por vez, então um grande nunca fica inteiro na memória; seus pedaços ficam no armazenamento do navegador, ou no Sailfish OS na pasta do próprio Erevos. Um navegador dá a um site um espaço limitado: quando acaba, nada do arquivo é guardado, e o Erevos avisa. Fotos, textos, músicas e vídeos abrem só na memória, até 256 MB cada, e fecham quando o espaço bloqueia; um PDF não é mostrado lá: salve-o para lê-lo com outro app. **Salvar neste dispositivo** (no Sailfish OS **Salvar no telefone**) pergunta antes; num navegador aceita até 256 MB, enquanto o Sailfish OS grava em Downloads um arquivo de qualquer tamanho um pedaço por vez. Num navegador o servidor WebDAV precisa deixar o app web entrar, como para os backups; o Sailfish OS não tem cópia no WebDAV.
- **Formatos:** no Android tocam MP3, AAC e M4A, FLAC, Ogg e Opus, WAV, AMR, MP4, MKV, WebM e 3GP, também um arquivo que chegou sem tipo, reconhecido pelo final do nome, como os arquivos de outros apps costumam chegar. No app para computador e num navegador, o que o navegador toca deles: nem 3GP nem AMR.
- **A tela de reprodução:** toque na barra da música que está tocando embaixo na Coleção, ou em **Tocando agora** sob um arquivo de música, para ver a capa, o título, o artista e o álbum como o arquivo os diz (senão, o nome), uma barra para tocar ou arrastar até outro ponto, anterior, tocar ou pausar e próxima, **Aleatório**, **Repetir** (a lista, ou o arquivo) e a velocidade, de 0.5× a 2×, e a lista, com a que está tocando marcada: toque em outra para ouvi-la. Um vídeo, ou música de 10 minutos ou mais, começa onde você parou: o ponto fica no catálogo da Coleção, criptografado com ele, em nenhum outro lugar do telefone, e só para este aparelho. A notificação e a tela de bloqueio mostram o título, o artista e a capa só com **Mostrar o título na notificação** ligado; senão, só **Reproduzindo**.
- **Legendas:** um arquivo .srt ou .vtt na mesma pasta de um vídeo, com o nome dele (film.mkv e film.srt, ou film.en.srt), aparece como suas legendas, lido dos seus pedaços criptografados como o vídeo; **Legendas ligadas** no alto as desliga, e liga de novo.
- **Playlists:** no alto de **Música**, **Nova playlist** cria uma; as músicas entram pelo menu delas (**Adicionar a uma playlist**) ou escolhidas juntas (segure uma, depois **Playlist**). Abra-a para tocá-la em ordem ou em ordem aleatória, mover uma música para cima ou para baixo, ou tirá-la: ela fica na Coleção. As playlists ficam criptografadas com a Coleção, nunca sem criptografia.
- **Rádio:** a aba **Rádio** tem estações de rádio pela internet, cada uma pelo link dela; **+** ali adiciona uma. Só links https: o Erevos não abre http sem criptografia, então uma estação que tem só um link http não pode ser adicionada. Um link de playlist (.m3u, .pls) é lido uma vez, ao ser adicionado, para pegar o link do próprio fluxo; um fluxo HLS (.m3u8) toca no telefone. Uma estação toca como a música, com a mesma notificação, o mesmo **Parar a reprodução quando o espaço é bloqueado** e o botão de pânico; o título que ela envia aparece na tela de reprodução, e na notificação só quando **Mostrar o título na notificação** está ligado. A menos que **Tocar pelo Tor** esteja ligado, mais abaixo, a estação, e quem mantém o servidor dela, vê o endereço IP do seu aparelho enquanto toca, como qualquer site, e o Erevos avisa antes de tocar a primeira. O Erevos não envia mais nada a uma estação, e só “Erevos” como nome. As estações ficam criptografadas com a Coleção.
- **Encontrar uma estação:** **Adicionar uma estação** também busca no Radio Browser (radio-browser.info), um diretório livre de estações a que qualquer um pode adicionar: ele recebe só as palavras que você digita, quando aperta **Buscar**, e vê o endereço IP do seu aparelho, como a estação. Só aparecem estações para as quais ele tem um link https; um toque adiciona uma. Com o **Pelo Tor** ligado em **Listas de rádio e TV**, mais abaixo, a busca vai pelo Tor e o Radio Browser não vê o seu endereço IP.
- **Uma lista pronta de um país:** **Adicionar uma estação** também adiciona, com **Adicionar as estações deste país**, as estações mais ouvidas do Radio Browser no país que você escolher, até 100, cada uma com um link https. O Radio Browser é consultado uma vez, quando você toca, e vê o endereço IP do seu dispositivo, a menos que **Pelo Tor** esteja ligado em **Listas de rádio e TV**.
- **Uma playlist com muitas estações:** um link de playlist (.m3u, .pls) que traz muitas estações adiciona todas, e **Importar um arquivo de playlist** adiciona as estações de um arquivo .m3u ou .pls do seu aparelho, lido ali e não enviado a lugar nenhum. Só estações com link https são adicionadas (no máximo 500 de uma lista), e o Erevos diz quantas ficaram de fora.
- **Quando um fluxo cai:** se o servidor de uma estação, ou um proxy no caminho, encerra o fluxo, ou a rede cai por um instante, o Erevos pede a estação de novo sozinho depois de 1, 2, 4… segundos (no máximo 30), enquanto você quiser ouvir, no Android, no computador e no navegador. Depois de 12 tentativas seguidas, ele para e avisa.
- **TV:** a aba **TV** guarda canais de TV, cada um pelo seu link https, nos grupos que a lista deles dá, com uma fileira para mostrar um grupo e uma busca pelo nome. Um toque toca um canal na tela inteira, como um vídeo (no Android a tela fica acesa enquanto toca), com o mesmo **Parar a reprodução quando o espaço é bloqueado** e o botão de pânico; não há guia de programação. Toca no Android, no app de computador e em um navegador; lá um fluxo HLS toca pelo hls.js, e só quando o servidor dele deixa o app web lê-lo.
- **Adicionar canais:** o **+** em **TV** adiciona uma lista pelo link (.m3u), lida uma vez ao ser adicionada, um arquivo de lista do seu aparelho (**Importar um arquivo de lista (.m3u)**), lido ali e não enviado para lugar nenhum, ou um canal pelo link. Só são adicionados canais com link https, cada link uma vez, até 15.000 em cada Coleção, e o Erevos diz quantos ficaram de fora. Segure um canal para renomeá-lo, apagá-lo ou apagar todo o grupo dele, ou mandá-lo com **Enviar para uma conversa**, abaixo; o menu de uma estação de rádio também tem **Enviar para uma conversa**.
- **Uma estação ou um canal na conversa:** **Enviar para uma conversa** o envia como cartão, a um contato ou a um grupo, assim que a conversa abre. Um toque no cartão o reproduz ali: a estação continua na conversa, com **Pausar** e **Parar** no cartão, e o canal enche a tela. Nada toca sozinho, e nada é pedido ao servidor dele antes do toque. Quem o enviou escolheu esse servidor, que vê o endereço IP do seu aparelho enquanto toca, por isso com **ANONYMOUS** ou **INVISIBLE** o Erevos avisa uma vez em cada conversa. Com **Tocar pelo Tor** ligado, abaixo, ou numa conversa que vai só pelo Tor, toca só pelo Tor. O das conversas ocultas para assim que elas fecham. O Erevos Lite, um Erevos anterior, um SMS e as conversas de outras redes recebem o nome e o link como texto.
- **iptv-org:** **Adicionar canais** oferece o iptv-org (github.com/iptv-org/iptv), uma lista pública de canais gratuitos: **iptv-org por país**, primeiro a região do seu aparelho, ou **iptv-org: todos os canais**, mais de 10.000. O servidor dele vê o endereço IP do seu aparelho quando a lista é buscada, e cada canal quando toca, a menos que **Tocar pelo Tor** esteja ligado. Com o **Pelo Tor** ligado em **Listas de rádio e TV**, mais abaixo, a lista é buscada pelo Tor, então o servidor dela não vê o seu endereço IP; cada canal ainda vê quando toca, a menos que **Tocar pelo Tor** também esteja ligado.
- **O que um canal vê:** a menos que **Tocar pelo Tor** esteja ligado, mais abaixo, o canal, e quem mantém o servidor dele, vê o endereço IP do seu aparelho enquanto toca, como qualquer site, e o Erevos avisa antes de tocar o primeiro. Os logotipos só aparecem com **Mostrar os logotipos dos canais** ligado nos ajustes da Coleção, porque o servidor de cada logotipo também vê o seu endereço IP; senão, um ícone de TV. Os canais são guardados criptografados com a Coleção.
- **Listas de rádio e TV pelo Tor:** nas configurações da Coleção, o cartão **Listas de rádio e TV** tem o **Pelo Tor**, desligado a menos que você o ligue. Ligado, o Erevos pede só pelo Tor, seja qual for a definição de Tor do espaço, a busca no Radio Browser, uma playlist ou lista de TV buscada pelo link, a lista do iptv-org e os logotipos dos canais, então os servidores deles não veem o endereço IP do seu aparelho. É mais lento e espera enquanto o Tor inicia. Tocar as próprias estações e canais tem a sua própria chave, logo a seguir.
- **Tocar pelo Tor:** no Android, as configurações da Coleção também têm o **Tocar pelo Tor**, desligado a menos que você o ligue. Ligado, as estações e os canais tocam só pelo Tor, então nem eles nem quem mantém os servidores deles veem o endereço IP do seu aparelho; se o Tor não iniciar, nada toca direto no lugar. É mais lento e espera enquanto o Tor inicia, e um canal de TV pode demorar a começar ou travar por um momento. Enquanto o espaço envia tudo pelo Tor, eles tocam pelo Tor mesmo com ele desligado. Desligado, tocam direto: antes de tocar o primeiro, o Erevos avisa que o servidor dele vê o seu endereço IP, com um botão **Tocar pelo Tor** que o liga e toca pelo Tor, e **Prosseguir**, que toca direto. Só o Android os toca pelo Tor: em outros lugares, com ele ligado, eles não tocam, e o Erevos diz por quê; num computador também não enquanto o espaço envia tudo pelo Tor.

**Por quê:** algumas fotos e arquivos, um passaporte, um contrato, uma imagem, não devem ficar na galeria para qualquer app ler nem viajar numa conversa. A Coleção os guarda com a mesma criptografia das conversas, separados delas. Quando um arquivo é salvo no telefone ou aberto com outro app, ele está fora do Erevos, sem criptografia.

## Backups {#backup}

Um backup guarda tudo o que o Erevos mantém neste celular: todos os espaços, com os contatos, as chaves das conversas,
as mensagens, as fotos, os arquivos, as mensagens de voz, as conversas importadas, as conversas ocultas{-,}{+ e as contas
Matrix, XMPP e Nostr de cada um,} a Conversa comigo dele, o bloqueio e a senha de pânico, e as configurações que vão com
você para outro celular. Dentro dele cada espaço continua selado com a própria senha, e o backup é selado de novo com
uma senha própria. As fotos, os arquivos e as mensagens de voz dele vão em arquivos próprios ao lado dele, de até 4 MB
cada, cujos nomes começam como o dele; um backup automático usa também os arquivos dos anteriores: mantenha junta a
pasta toda. Fica em **Configurações** → **Dados e dispositivos** →
**Backups**.

**Por quê:** um celular se perde, quebra ou é trocado, e nenhum servidor guarda nada do Erevos para trazê-lo de volta:
sem um backup, as conversas, as fotos e as chaves que estão nele vão embora com ele. Um backup é criptografado com uma
senha própria antes de sair do Erevos, então o lugar que o guarda não lê nada dele.

**Um lembrete após duas semanas:** sem backup há 14 dias, manual ou automático, a tela inicial diz **Fazer um
backup**, com quantos dias; um toque abre Backups, **Agora não** repete em três dias. Não num dispositivo vinculado.

**Uma restauração interrompida:** se o Erevos fechar enquanto restaura um backup (forçado ou com o celular desligado),
o celular pode ficar parte backup, parte de antes. Na próxima abertura, a tela inicial diz **A restauração não
terminou**: restaure o mesmo backup de novo (um toque abre Backups). **Agora não** repete na próxima abertura. Um backup feito à mão também o encerra.

1. **Fazer um backup:** em **Fazer um backup**, toque em **Numa pasta**, escolha uma pasta (no celular, num cartão de
   memória, ou num app de nuvem que mostre as pastas dele ali; num computador, qualquer pasta), digite duas vezes uma
   senha para o backup (pelo menos 12 caracteres, ou quatro palavras) e toque em **Salvar**. Num navegador o botão é
   **Fazer um backup**, e o backup e os arquivos dele vão para o menu de compartilhamento ou para os downloads: o
   primeiro na hora, e cada um dos seguintes depois de um toque em **Salvar**. Enquanto é feito, o cartão diz o que
   faz e quanto falta. Depois diz o tamanho total, com os arquivos ao lado, quando começou e quando terminou (a hora
   no nome dele é a do começo), e o que não está nele: o próprio Erevos e o que ele guarda só por um tempo{~, nem os
   arquivos da Coleção que estão inteiros no servidor WebDAV dela, que uma restauração busca de lá, nem uma Coleção
   que você deixa fora dos backups}. No Android e no app para computador, o Erevos depois o lê de volta da pasta, como
   depois de cada backup automático (veja **Verificar as cópias** mais abaixo), e diz o que encontrou. Quando termina,
   um aviso diz.
   Enquanto isso, no Android, um aviso silencioso também mostra quanto já foi, com uma barra, como em todo backup que leva mais de alguns segundos, automático ou enviado a um servidor; ele some quando o backup termina. Ao lado da porcentagem, em Backups e no aviso, ele diz mais ou menos quanto falta para a etapa em andamento. Um backup automático, ou pedido com **Fazer backup e conferir agora**, mostra sua barra também em Backups, mesmo se você sair da tela e voltar.
2. **Backups automáticos:** escolha **A cada 6 horas**, **Todo dia** ou **Toda semana**, depois uma pasta e uma senha.
   O Erevos faz um enquanto está aberto, assim que o último é mais antigo que isso: quando um espaço abre, a cada 15
   minutos e quando vai para o segundo plano, antes de bloquear; nunca sem um espaço aberto. Cada um escreve só as
   fotos, os arquivos e as mensagens de voz que são novos desde o anterior, e nomeia de novo os arquivos dos
   anteriores para o resto, então um a cada 6 horas custa pouco. A pasta guarda os 3 mais recentes, com todos os
   arquivos de que eles precisam, e apaga os arquivos de que nenhum precisa. Um que falhou é tentado de novo quando um
   espaço abre, ou uma hora depois. Abaixo deles ficam **Fazer
   backup agora**, **Mudar de pasta** e **Alterar senha**; **Desativado** os interrompe, e os já feitos ficam na
   pasta. Eles também podem ir só para um servidor, sem pasta aqui: o **WebDAV** do primeiro início os configura assim,
   todo dia, e o cartão deles passa a dizer **Só para** e o nome do servidor, com **Escolher uma pasta** para mais uma
   cópia por perto. **Parar de enviar**, para esse servidor, também os interrompe.
3. **Também para um servidor:** um backup pode ir também para uma pasta num servidor que você escolher e que fale
   WebDAV, como o seu próprio Nextcloud. **Adicionar um servidor** em **Também para um servidor**, ou **Para um
   servidor (WebDAV)** em **Fazer um backup**, pede o endereço da pasta, um nome de usuário e, melhor, uma senha de
   aplicativo só para o Erevos: toque em **Conectar**, e o primeiro backup vai para lá. Com os backups automáticos
   ligados, no Android e no app para computador, cada um vai para lá também: o servidor guarda os 3 mais recentes, com
   todos os arquivos de que eles precisam, e cada um envia só o que é novo. Antes de reutilizar uma foto ou um arquivo
   que um backup anterior já enviou, cada um o lê de volta do servidor para ter certeza de que continua como foi
   enviado, então também baixa esses: com muitas fotos são muitos dados, também em dados móveis ou pelo Tor. Sem eles,
   e no web app, que não faz backups sozinho, um vai para lá quando você o envia, com uma senha que você digita a cada
   vez: **Enviar um backup agora**, em **Também para um servidor**. Em **Fazer um backup**, o botão diz então **Para**
   e o nome do servidor, e envia um na hora; com os backups automáticos ligados, envia um deles, com a senha deles, e
   nenhum para a pasta. Depois o Erevos o verifica no servidor (veja **Verificar as cópias** mais abaixo) e diz o
   tamanho total e quando começou e terminou. Um enviado com senha própria vai inteiro a cada vez, com cada foto e
   arquivo, e o servidor guarda inteiros os 3 mais recentes: o Erevos diz isso ao pedir a senha, e no Android também
   quanto é, mais ou menos. Desligar os backups automáticos mantém o servidor, para os backups que você envia; **Parar
   de enviar** o esquece, e os que estão lá ficam. Cada servidor tem uma chave **Pelo Tor**, no seu cartão e no
   formulário que adiciona um, desligada a menos que você a ligue (veja **Num servidor** mais abaixo). No Android o
   formulário também tem **SSH (SFTP)**, para qualquer servidor em que você entra com SSH, sem instalar mais nada lá:
   digite **Servidor**, **Porta** se não for a 22, **Nome de usuário** e **Pasta**, que já precisa existir, e uma
   **Senha**, ou deixe-a vazia e adicione a linha em **A chave deste celular** ao \`.ssh/authorized_keys\` desse
   usuário no servidor. Antes de entrar pela primeira vez, o Erevos mostra a impressão digital da chave do servidor e
   pergunta **Este é o seu servidor?**; ele guarda essa chave e nunca envia nada, nem senha nem backup, a um servidor
   que mostre outra. Vai para lá o mesmo que vai por WebDAV: backups criptografados no celular, com nomes aleatórios.
   Para comparar a impressão digital, rode no servidor \`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub\`; a chave
   que o Erevos vê também pode ser a ecdsa ou a rsa, nos arquivos ao lado. Se você entra só com a chave do celular,
   lembre que um celular novo tem uma chave nova: os pedaços do backup dados a amigos trazem de volta o servidor e a
   impressão digital dele, mas nada que entre, então o Erevos mostra a linha do celular novo, para adicionar antes no
   servidor.
4. **Também para o Google Drive:** no Android, os backups automáticos também podem ir para o seu Google Drive, numa
   pasta chamada {=Erevos} que o Erevos cria lá, ou só para lá. **Entrar com o Google**, em **Também para o Google Drive**,
   diz primeiro o que o Google passa a saber, como o **Google Drive** do primeiro início: os backups saem criptografados
   e o Google não consegue lê-los, mas sabe quem você é, vê quando um chega e qual o tamanho dele, e pode entregar isso
   se pedirem; no INVISIBLE diz também que o login acontece no seu navegador, fora do Erevos, não pelo Tor. A página do
   Google pede então, no navegador, que você deixe o Erevos guardar arquivos no seu Google Drive: o Erevos só tem acesso
   aos arquivos que criou lá, a nada mais do seu Google Drive. Cada backup automático vai então para lá também, enviado
   e verificado como num servidor, e a pasta guarda os 3 mais recentes. Sem pasta no celular e sem servidor, o cartão
   deles diz **Só para o Google Drive**. **Parar de enviar** revoga no Google o acesso do Erevos, e os backups que estão
   lá ficam. Os pedidos ao Google vão como diz a escolha de Tor do espaço, como os backups para um servidor. Não está
   no Erevos do F-Droid: instalado por cima de um Erevos que enviava backups para lá, ele não envia nenhum, diz isso
   em **Também para o Google Drive**, e o **Parar de enviar** dele ainda retira no Google o acesso do Erevos.
5. **Restaurar:** toque em **Restaurar um backup**, escolha o arquivo e digite a senha dele. O Erevos pergunta mais
   uma vez, encontra os arquivos do backup ao lado dele, ou pede que você os escolha, ou a pasta deles (para um backup
   automático, escolha todos os arquivos da pasta, pois alguns dos arquivos dele podem começar como o nome de um
   backup anterior), depois põe o
   backup no lugar de tudo o que há no celular, e abre como estava quando o backup foi feito, com as senhas usadas
   então. Se um dos arquivos dele faltar, estiver danificado ou for de outro backup, o Erevos diz qual, e nada muda, a não ser que você escolha restaurar o resto sem ele: então as fotos, os arquivos e as mensagens de voz do celular ficam como estão, e os que ele contém não voltam. **Restaurar de um
   servidor** procura na pasta para onde vão os backups automáticos, ou numa que você indicar com usuário e senha, e
   mostra os backups que estão lá, os mais recentes primeiro: escolha um, digite a senha dele, e ele é restaurado do
   mesmo jeito, com os arquivos dele de lá. **Restaurar do Google Drive** faz o mesmo com os backups da pasta {=Erevos}
   dele, depois de entrar com o Google quando os backups automáticos não vão para lá.
   Enquanto ele é restaurado, uma barra sob **Restaurar um backup** mostra quanto já foi, e no Android também um aviso silencioso com uma barra, como quando um backup é feito; os dois somem quando o Erevos abre de novo como o backup o tem.

- **Guarde a senha do backup:** nada abre um backup sem ela, e ninguém pode recuperá-la. Sem bloqueio com senha, a
  senha do backup é tudo o que o protege. Quem tem o arquivo pode testar senhas nele tão rápido quanto o computador
  dele permite, sem nenhum celular para atrasá-lo, então uma curta não resiste: o Erevos não aceita nenhuma com menos
  de 12 caracteres.
- **Os backups automáticos guardam a senha deles no celular,** para não precisarem de senha a cada vez. Quem abrir a
  pasta deles ainda precisa das senhas dos espaços para ler as conversas.
- **O que ocupa espaço:** no Android, **Medir** em **O que ocupa espaço** mostra quanto espaço o Erevos ocupa no telefone, por tipo: {~a Coleção com |}as fotos e ficheiros das conversas, as mensagens de voz, o histórico das conversas, o Tor e os restos de escritas que não terminaram. Cada cópia automática contém tudo isto, assim vê-se porque é grande. Só se olham os nomes e tamanhos dos ficheiros, no telefone, e nada é enviado.
- **Restos:** fotos e ficheiros que já nenhuma conversa{~, Coleção|} ou importação nomeia, como os de uma importação que parou a meio, ficam no telefone e em cada cópia. Em **Restos**, escreve um de cada vez, ou vários de uma vez separados por vírgulas ou espaços, o PIN de cada uma das tuas conversas ocultas e a palavra-passe de qualquer outro espaço, e toca em **Procurar restos**: o Erevos lê que ficheiros cada um deles e este espaço nomeiam, e mostra quanto nenhum nomeia. **Apagá-los** apaga-os, depois de confirmares mais uma vez. Um lugar que não abriste ali perde as suas fotos e ficheiros: abre todos primeiro. Um ficheiro escrito no último dia nunca é tomado{~, nem o que a câmera capturou com o Erevos bloqueado enquanto espera pelo seu espaço}, e as cópias já feitas guardam tudo. Antes de contar qualquer coisa, pergunta se você digitou cada PIN e senha: não pode saber se você tem conversas ocultas ou outro espaço, então pergunta toda vez, e não conta nada até você dizer.
- **O último backup confirmado:** onde backups automáticos podem ser feitos, o cartão no topo de **Backups** diz quando foi feito o mais recente que se sabe estar lá e onde, o que um backup contém, se ele é mais antigo do que deveria e por que o último falhou, se falhou. **Teste de restauração** pede a senha dos backups automáticos, como uma restauração pediria, verifica se é a certa, depois lê de volta o backup mais recente de cada lugar e o abre, como **Verificar agora**. Nada do que o Erevos guarda muda: você fica sabendo que ainda lembra a senha e que o backup abre, antes do dia em que precisar dele. O cartão também diz se esse backup foi lido de volta desde que foi feito: um que está lá ainda não é um que se sabe que abre. **Fazer backup e conferir agora** faz um e o lê de volta; o que o último **Teste de restauração** encontrou continua dito. Os outros lugares dos backups e o espaço ocupado ficam em **Mais opções**.
- **Um servidor que não diz nada:** o Erevos espera cerca de três minutos por um sinal de vida, mais para um arquivo a caminho e pelo Tor, depois o deixa, avisa no cartão e tenta de novo mais tarde. Uma restauração não espera um backup automático a caminho de um servidor: ele para ali, e é feito em outra hora.
- **Verificar as cópias:** depois de cada cópia numa pasta, automática ou feita à mão, no Android e na app para computador, o Erevos volta a lê-la da pasta: abre com a sua palavra-passe, cada parte que nomeia está lá, com o seu tamanho, e duas partes escolhidas ao acaso são lidas por inteiro. Na pasta de um app de nuvem, esse app pode ainda estar a enviar a cópia para o seu servidor enquanto o Erevos a lê: então uma verificação que não a encontra inteira volta a olhar algumas vezes ao longo de cerca de quatro minutos. Depois de uma cópia feita à mão, **Verificar de novo** por baixo do que a sua verificação encontrou volta a olhar mais uma vez, enquanto o seu espaço se mantiver aberto. De um servidor só olha então para a lista: a cópia e cada parte que nomeia estão lá, cada uma com o tamanho com que foi enviada, por isso nada é descarregado. **Verificar agora** descarrega também a cópia mais recente do servidor e dez das suas partes. Uma parte em falta ou danificada aparece a vermelho: faz uma cópia agora e verifica de novo. **Verificação completa da pasta** lê por inteiro cada parte lá e compara-a com o SHA-256 que a cópia anotou para ela: alguns minutos com muitos GB, e nada sai do telefone. Quando um arquivo do Erevos no celular está lá e não pode ser lido, a tela inicial diz **Parte do que o Erevos guarda não pode ser lida**: nada é salvo por cima dele e nenhum backup automático roda até você restaurar um backup ou tocar em **Começar vazia**, que põe o arquivo danificado de lado e não apaga nada. Uma página de mensagens danificada só é dita dentro do espaço, ou das conversas ocultas, a que pertence.
- **Num servidor:** o backup que vai para lá é selado com a senha dele como os outros, e essa senha nunca sai do
  celular, então o servidor não consegue abri-lo. O nome é aleatório e o arquivo parece bytes aleatórios, de um entre
  poucos tamanhos, então nenhum dos dois diz que é do Erevos nem exatamente quanto guarda. As fotos, os arquivos e as
  mensagens de voz dele vão como envios próprios, todos do mesmo tamanho, cada um também com um nome aleatório e selado
  com a senha do backup, preso a esse backup e ao lugar dele nele, para que nenhum possa ser trocado, tirado ou vir de
  outro backup sem que se perceba; o servidor guarda cada um enquanto algum dos backups que ele guarda precisar dele,
  e depois o apaga. Os nomes deles têm o mesmo comprimento que o do backup, mas o tamanho os distingue dele, então o servidor pode contá-los e saber assim mais ou menos quanto o backup guarda. O que um backup interrompido deixou lá é apagado antes que o próximo vá, então um servidor que ficou sem espaço volta a ter. Um arquivo que o servidor mantém bloqueado, como o Nextcloud pode fazer por até uma hora depois de cortar um envio que demorou mais do que ele permite, vai na hora com outro nome; só uma pasta que mantém todos os nomes bloqueados interrompe o backup, e o Erevos avisa. O servidor ainda
  vê sua conta, quando chega um e mais ou menos o tamanho. No Android, os backups vão para lá como diz a escolha do espaço em
  **Configurações** → **Servidor e redes** → **Tor**{+, como o Matrix}: com **Tudo** só pelo Tor, então o servidor não vê o
  endereço do celular; com **Mensagens** pelo Tor assim que o Tor está pronto, e direto enquanto o Tor inicia ou
  quando falha; com **Nada** direto, e o servidor vê o endereço do celular. Um backup espera primeiro até dois minutos
  o Tor iniciar, e **Também para um servidor** diz por onde vai agora. No app para computador quem os envia é o
  próprio app, não a página dele, pois uma página não pode chegar a um servidor assim; no web app quem os envia é o
  navegador, que só chega a um servidor configurado para deixar o web app entrar (CORS), o que o Nextcloud não é de
  fábrica. Nenhum dos dois tem Tor para isso: enquanto um espaço envia **Tudo** pelo Tor, nenhum vai de lá. No web app
  a senha do servidor fica guardada no navegador, selada com uma chave que o navegador não entrega. **Restaurar de um
  servidor** baixa o que você escolher do mesmo jeito, pelo Tor como diz o espaço, e não escreve nada lá; uma senha
  digitada para isso serve só para essa restauração e não fica guardada. Pelo Tor nenhum arquivo de um backup maior que
  64 MB chega, e direto nenhum maior que 100 MB, o máximo que o Erevos aceita num download: então baixe o backup e os
  arquivos dele do servidor e toque em **Restaurar um backup**. Um Erevos anterior a esta versão não abre um backup
  assim. O Google Drive não é um desses servidores: ele tem um lugar próprio, **Também para o Google Drive** acima,
  porque o Google vincula os backups à sua conta.
  A chave **Pelo Tor** de cada servidor, desligada a menos que você a ligue, vale mais que a escolha do espaço para
  esse servidor: ligada, os backups dele vão só pelo Tor, seja qual for a definição de Tor do espaço, e esperam o Tor
  iniciar, então o servidor não vê o endereço do celular. **Restaurar de um servidor** e o formulário que adiciona um
  servidor têm a mesma chave, e a entrada com Nextcloud segue a chave do servidor para o qual se entra: a página no
  navegador em si vai como sempre. O app de computador e o app web não têm Tor: um servidor com a chave ligada não
  recebe nada de lá. As partes do backup que você dá a amigos ([Partes do backup com amigos](#backup-pieces)) não
  levam a chave.
- **O que um backup guarda:** depois que a senha dele abre um backup, e antes de **Substituir tudo**, o Erevos diz o que
  há nele: quando foi feito, o tamanho com as fotos, os arquivos e as mensagens de voz{~, e quantos SMS e chamadas do
  telefone ele guarda|}. Um feito neste celular diz isso, a menos que o Erevos tenha sido instalado de novo nele desde
  então, como depois de formatar o celular. Diz também que o que foi escrito depois não está nele, para que um backup
  mais antigo que as suas conversas não seja posto de volta sem você perceber. Dos espaços que há dentro dele não se diz
  nada: cada um continua criptografado com a própria senha, e nada diz quantos são. Um backup guarda, criptografado com
  o resto, quando foi feito; um de antes desta versão só diz isso se o nome do arquivo disser
  (erevos-backup-2026-11-30-0501…), e um Erevos mais antigo não leva isso em conta.
  Antes de **Substituir tudo** ele também diz, em três listas curtas, o que volta, o que começa ou se conecta de novo
  e o que não volta, conforme cada parte do Erevos e o que este backup guarda.
- **Conversas que continuaram depois do backup:** restaurar devolve as chaves de cada conversa como estavam então. As
  mensagens que chegaram depois do backup e já foram lidas não estão nele. Uma conversa que continuou depois do backup
  deixaria de abrir mensagens novas, então cada conversa restaurada, a do espaço e a de cada lugar oculto quando abre,
  começa sozinha e em silêncio uma conversa nova com cada contato, a partir das chaves mais novas que ele deu a ela, e o
  {=Erevos} dele segue nela. As suas mensagens que ainda têm uma marca (✓) vão de novo sozinhas: os dois telefones enviam
  outra vez, uma vez, as próprias mensagens das duas últimas semanas que ainda têm um ✓, e o outro telefone mostra cada
  uma só uma vez, mesmo que já a tivesse. Não são enviadas de novo as mensagens agendadas para mais tarde, as mensagens
  de segurança e as fotos para ver uma vez. O mesmo acontece sempre que as mensagens de um contato deixam de abrir neste
  telefone, por exemplo porque ele restaurou um backup mais antigo: o Erevos começa sozinho e em silêncio uma conversa
  nova criptografada com ele, no máximo uma vez por hora, e as mensagens que já estão na conversa ficam como estão. Nas
  conversas ocultas, quando o servidor não pode ser alcançado, a primeira mensagem da conversa nova vai também pelos
  servidores Nostr do contato. Uma conversa movida do espaço para as conversas ocultas dele começa a conversa nova com a
  chave do espaço, então o número de segurança dela continua o mesmo.
  Onde as chaves que cada telefone guarda do outro são antigas demais para começar com elas, como depois de um backup
  mais antigo que as chaves mais novas de um telefone, ou numa conversa movida para as conversas ocultas há muito tempo,
  cada telefone também dá sozinho ao outro as suas chaves mais novas, fora da conversa, assim que uma mensagem do outro
  não abre, e a conversa nova começa com elas, desde que os dois telefones tenham um Erevos que faça isso. As conversas
  ocultas fazem tudo isso só enquanto estão abertas, a não ser que **Receber quando fechadas** esteja ligado.
  Enquanto uma conversa faz isso, os **Detalhes** dela dizem numa linha em que ponto está neste telefone: o que ainda
  falta acontecer, ou a que horas começou pela última vez uma conversa nova ou deu as suas chaves, por um dia depois.
  Com um contato cujo {=Erevos} é mais antigo, peça de
  novo o link de contato dele. Antes de
  uma conversa restaurada escrever de novo, as conversas dela pulam adiante das chaves que podem ter usado desde o
  backup, para que nenhuma chave sele duas mensagens: uma selada duas vezes deixaria quem guardou os dois pacotes ler os
  dois juntos. Em um grupo, um membro restaurado pede ao {=Erevos} do administrador que o ponha de novo, o que funciona
  enquanto o grupo avançou só um pouco; se não, peça para ser adicionado de novo.
- [+] **Matrix, XMPP e Nostr:** as contas de cada espaço e de suas conversas ocultas estão no backup. Uma chave **Nostr**
  volta com as conversas dela, como estavam. Uma conta **XMPP** volta com a sessão, os contatos, as conversas e as
  chaves que ela conhece dos outros, e segue como um novo dispositivo da conta: mantém a chave de identidade, então os
  apps dos seus contatos ainda conhecem a chave dela, mas pega um novo ID de dispositivo, um novo resource e novas
  chaves, cada conversa recomeça, e o dispositivo antigo sai das listas de dispositivos da conta assim que ela se
  conecta. Ela não consegue ler as mensagens criptografadas para o dispositivo antigo depois do backup. Uma conta
  **Matrix** é solta neste celular, sem sair no servidor, o que encerraria o dispositivo no celular de onde veio o
  backup; o espaço entra de novo, como um novo dispositivo, e a chave de segurança dele abre as mensagens de antes.
  Postas de volta como estavam, as conversas de um dispositivo assim usariam de novo chaves de mensagem que os outros
  recusam, e o celular de onde veio o backup pode ainda estar usando o dispositivo.
- **Conversas fechadas:** um backup guarda também o que **Tocar as chamadas quando fechadas** e **Avisar quando chega
  uma mensagem** das conversas ocultas, e **Também enquanto outro espaço está aberto**, precisam. Assim, depois de uma
  restauração, também em outro celular, eles continuam como estavam. Um backup de antes desta versão não tem nada
  disso: restaurá-lo os deixa como o celular os tem.
- **Configurações:** um backup guarda as configurações que são suas e não do celular: o idioma,{~ os módulos,} a
  vibração, os avisos em segundo plano e o número no ícone, a economia de bateria, a privacidade da tela, a qualidade
  das fotos, se o Telefone abre sem a senha, e como o Erevos chega aos celulares por perto (levando as mensagens deles,
  na mesma Wi-Fi, por Wi-Fi Direct, Wi-Fi Aware e um rádio LoRa, que só volta a ligar onde este celular o conhece). No
  Android ele guarda também as respostas rápidas do Telefone e as chamadas que ele recusa, as de um grupo de contatos
  só onde este celular tem um grupo com esse nome na mesma conta. Os backups automáticos e o servidor deles voltam com
  a senha deles, mas não com a pasta, na qual o Android só deixa gravar o celular em que ela foi escolhida: em outro
  celular, **Backups** pede que você escolha uma, e até lá eles vão só para o servidor.
- **Um celular de cada vez:** um backup restaurado num segundo celular lê as mesmas filas do servidor que o primeiro, e
  cada um pega mensagens que o outro então nunca recebe. Use-o para mudar para um celular novo, não para manter dois.
- **O celular antigo foi perdido:** um celular que foi perdido ou roubado e ainda está ligado continua lendo as filas
  do servidor que conhecia, então mensagens enviadas para lá podem chegar a ele e nunca ao celular novo. Depois de
  restaurar o backup no celular novo, toque em **O celular antigo foi perdido** em **Backups** (depois de restaurar um
  backup de outro celular, o Erevos aponta para isso) e diga **Trocar as filas**. Cada espaço e suas conversas ocultas
  passam então para filas novas do servidor, cada um na próxima vez que abre aqui, e os seus contatos e grupos são
  avisados em silêncio. As filas antigas são lidas aqui até cada contato escrever nas novas, 14 dias no máximo, e os
  links de contato e os QR codes que você deu antes valem por 14 dias, depois não mais. O que chega por Nostr{+, XMPP ou
  Matrix} ainda chega ao celular antigo. Depois de outra restauração, toque nele de novo.
- **Discrição:** todos os espaços mostram a mesma tela de Backups, e um backup guarda todos os espaços, então nenhum
  dos dois diz quantos espaços há nem se há conversas ocultas definidas. Os nomes dos arquivos dizem que são um backup do
  Erevos, e a quantidade e o tamanho deles mostram mais ou menos quanto está guardado.
- [~] **Os SMS do celular:** no Android, **Incluir os SMS nos backups** acrescenta os SMS e MMS do celular a cada backup a
  partir daí, com até 32 MB das imagens deles, enquanto o Erevos é o app de SMS. Eles são selados com a senha do
  backup como o resto. Restaurar o backup devolve aos SMS do celular cada mensagem que ele ainda não tem, e não apaga
  nenhuma; o Erevos tem de ser o app de SMS então também, ou o resto é restaurado sem eles. Os SMS são do celular, os
  mesmos em todos os espaços. Um Erevos mais antigo não abre um backup que contém SMS.
- [~] **As chamadas do celular:** no Android, **Incluir as chamadas nos backups**, em **As chamadas do celular**,
  acrescenta a cada backup a partir daí o histórico de chamadas do celular (as 10.000 chamadas mais recentes dele, sem
  o correio de voz) e a própria lista de números bloqueados do Android, enquanto o Android deixa o Erevos ler o
  histórico de chamadas; os números bloqueados só enquanto o Erevos é o app de Telefone ou SMS. Fica desligado até
  você ligar, e a escolha vai nos backups. Eles são selados com a senha do backup como o resto. Restaurar o backup
  acrescenta ao celular cada chamada e cada número bloqueado que ele ainda não tem, e não apaga nenhum; o Erevos tem
  de ser o app de Telefone então (**Configurações** → **Telefone e SMS** → **Telefone**), ou o resto é restaurado sem
  eles. O Android guarda mais ou menos as 500 chamadas mais recentes de cada SIM, então as mais antigas restauradas
  podem sumir conforme chegam chamadas novas. Um Erevos mais antigo não abre um backup que contém chamadas.
- [~] **Os SMS em ordem:** os fixados, as conversas arquivadas, a Lixeira, os rascunhos, o filtro e as marcas de spam de
  cada espaço, quanto tempo um SMS espera para poder ser desfeito, os SMS para enviar mais tarde (**SMS mais tarde**),
  os convites, os nomes dos seus contatos, se as mensagens para contatos do Erevos podem ir por SMS, e o chip escolhido
  para cada número estão em todo backup, selados com a senha do espaço como o resto. O chip escolhido só volta no mesmo celular, pois cada celular dá aos seus chips identificadores próprios: em outro, os SMS e as chamadas vão pelo chip padrão dele até você escolher um lá. Um SMS para mais tarde cuja hora
  chegou antes da restauração não sai sozinho, pois o celular de onde veio o backup pode já tê-lo enviado: ele aparece
  como não enviado, e um toque nele o envia ou o apaga. Um cuja hora ainda não chegou sai na hora dele. Um Erevos mais
  antigo não abre um backup que os contém; um feito por um {=Erevos} mais antigo restaura como sempre, sem eles.
- **O que nunca volta:** o que pertence ao próprio celular não vem com nenhum backup, então uma restauração em outro
  celular não consegue trazê-lo: a digital ou o rosto, cuja chave o Android guarda no chip daquele celular; as pastas
  em que o Erevos pode gravar, como a dos backups automáticos, nas quais o Android só o deixa entrar no celular em que
  foram escolhidas; o que o Android permite ao Erevos{~ e quais apps fazem as chamadas e enviam os SMS}, que só você pode
  permitir em cada celular, por isso depois de uma restauração no Android abre **Permissões**{~ para os módulos ativados};
  {~o histórico de chamadas e a própria lista de números bloqueados do Android, a menos que **Incluir as chamadas nos
  backups** estivesse ligado, como acima; |}e a contagem de senhas erradas.{+ Uma conta XMPP volta como um novo dispositivo dela mesma e o Matrix entra de novo, como
  acima,}{- Os dispositivos conectados se conectam de novo, como abaixo.}{+ e os dispositivos conectados se conectam de novo, como abaixo.}
- **Dispositivos conectados:** uma conexão fica com o celular e o computador em que foi feita, e nenhum backup a
  guarda, mas um backup guarda o que permite ao celular em que é restaurado pedir a cada um deles que se conecte de
  novo. Depois de restaurar um backup em outro celular, abra lá **Configurações** → **Dados e dispositivos** →
  **Dispositivos conectados**: em **Do backup**, toque em **Pedir para conectar de novo** para cada dispositivo que
  ainda é seu, ou em **Esquecer** para um que não é. O dispositivo, que tem de estar ligado, mostra o pedido: toque lá
  em **Conectar de novo** só se foi você que restaurou o backup, senão em **Agora não**. Ele se conecta então ao
  celular novo sem código para ler, mantém as conversas dele e recebe o que veio desde então; as mensagens que
  chegaram ao celular antigo depois do backup ficam só nele. Depois de conectado de novo, nem o celular antigo nem
  quem tiver o mesmo backup chega a ele. Um pedido vale por 14 dias, e os dispositivos de um lugar oculto são pedidos
  de dentro desse lugar. Um dispositivo com um {=Erevos} mais antigo não mostra pedido: toque nele em **Desconectar este
  dispositivo**, depois conecte-o como na primeira vez, veja [Dispositivos conectados](#devices). Os contatos com esta
  versão param de escrever para os seus computadores até eles se conectarem de novo: o celular lhes dá
  uma nova lista dos dispositivos dele que não nomeia nenhum. Se o relógio deste celular estiver atrasado em relação
  ao do perdido, essa lista só vai para eles quando escreverem para ele, e os detalhes da conversa deles podem dizer
  que ela mudou no dia depois de você restaurar. O próprio backup de um computador conectado guarda as conversas do
  celular como estavam, mas não a conexão para escrever nelas: restauradas, elas podem ser lidas ali mas não se pode
  escrever nelas, e o Erevos avisa uma vez. Para escrever nelas, conecte esse computador ao celular de novo: as
  conversas que o celular ainda tem ficam, com o que chegou desde então, e as outras somem. No celular, desconecte o
  dispositivo que ele era antes. Faça os backups no celular.
- **Versões:** um backup só abre num Erevos tão novo quanto o que o fez, ou mais. Um feito por um {=Erevos} mais novo é
  recusado, sem mudar nada: atualize primeiro o Erevos para a versão mais recente. Um Erevos anterior à 6.0.0 diz de um
  backup da 6.0.0 em diante que não é um backup do Erevos: atualize-o também.

## Partes do backup com amigos {#backup-pieces}

A senha dos seus backups pode ir para amigos em partes, em **Configurações** → **Dados e dispositivos** → **Partes do
backup**: escolha **2 de 3**, **2 de 4**, **3 de 4** ou **3 de 5**, depois o mesmo número de contatos, e toque em
**Dar as partes**. Com os backups automáticos ligados, o Erevos confere se a senha que você digita é a deles. Com um
servidor em **Também para um servidor**, as partes podem guardar também o endereço, o nome de usuário e a senha dele,
para que com elas os backups de lá possam ser encontrados e abertos. Cada contato recebe uma mensagem que diz o que é,
e o {=Erevos} dele guarda a parte separada da conversa, em **Partes que você guarda para amigos**.

1. **Para recuperá-la:** peça as partes a um número suficiente deles. Cada um toca em **Mostrar o código** ao lado da
   sua, e você toca em **Escanear um código** em **Juntar suas partes**; ou tocam em **Copiar** e mandam o texto para
   você de outro jeito, e você cola e toca em **Adicionar**; ou, enquanto seu celular ainda tiver a conta, tocam em
   **Devolver na conversa**. Depois toque em **Juntar**: o Erevos mostra a senha e, com um servidor nas partes,
   **Restaurar desse servidor** lista os backups de lá.
2. **Uma senha nova:** assim que seus backups tiverem uma senha nova, as partes dadas antes deixam de servir: dê
   novas.

- **O que uma parte mostra:** nada. Menos partes do que as necessárias não dizem nada da senha, por mais poder de
  computação que se use: com elas, qualquer senha é tão provável quanto outra. Toda parte tem o mesmo tamanho, seja
  qual for a senha, e nada nela nomeia você ou os outros amigos.
- **No seu celular:** a mensagem fica na conversa, mas a parte dela não: depois de enviada, nada no seu celular
  guarda as partes, só para quem foram. Quem abrir um dos seus espaços fica sabendo para quem você deu partes, não a
  senha. As partes vão só para contatos do espaço, não para conversas ocultas.
- **O que isso não impede:** amigos suficientes juntos podem abrir seus backups se também conseguirem o arquivo:
  escolha pessoas que não se conheçam todas entre si. Alguém pode fingir ser você, de um número ou conta novos, para
  conseguir as partes: um amigo deve devolver a parte só para você pessoalmente, ou na conversa que já tem com você. Um
  amigo com um {=Erevos} mais antigo que esta versão vê a mensagem mas não guarda nenhuma parte.

**Por quê:** um backup é tão seguro quanto a senha dele, e uma senha forte se perde com facilidade. Dividida assim (o
compartilhamento de segredos de Shamir), nenhum amigo sozinho, e nenhum servidor, tem algo que o abra.

## Mudar para um celular novo {#new-phone}

Tudo o que o Erevos guarda vai para um celular novo em um só backup: cada espaço com as conversas ocultas, os contatos,
as mensagens, as fotos{~, os arquivos e a Coleção| e os arquivos}, as contas e os servidores, o bloqueio, a senha de pânico e as suas
configurações. Nenhum servidor guarda uma cópia disso para você, então nada chega sozinho: o backup leva tudo, selado
com a própria senha.

1. **No celular novo, instale o {=Erevos}:** a mesma versão do celular antigo, ou uma mais nova, pois um {=Erevos} mais antigo
   recusa um backup feito por um mais novo. Sem internet, o celular antigo pode dá-lo, veja
   [O Erevos para um telefone próximo](#give-app).
2. [~] **No celular antigo, prepare-o:** para os SMS do celular também irem, ative **Incluir os SMS nos backups** em
   **Backups**, e para o histórico de chamadas dele **Incluir as chamadas nos backups**. Uma Coleção deixada fora dos backups fica para trás: coloque-a de volta, ou dê a ela um servidor
   WebDAV, veja [Coleção](#collection).{+ Deixe a sua chave de segurança do Matrix à mão, pois o Matrix entra de novo no
   celular novo.}
3. **No celular antigo, faça o backup:** em **Configurações** → **Dados e dispositivos** → **Backups**, toque em
   **Fazer um backup**, ou em **Fazer backup agora** com backups automáticos. Faça-o por último, logo antes de mudar, e
   daí em diante não abra o Erevos no celular antigo: o que chega depois espera nos servidores pelo novo.
4. **Leve-o para lá:** copie o backup e todo arquivo cujo nome comece como o dele, todos em uma pasta, para o celular
   novo, por cabo, cartão de memória ou app de nuvem. Um backup no seu servidor não precisa ser copiado.
5. **No celular novo, restaure:** na primeira abertura, toque em **Eu já tenho o {=Erevos} em outro celular** (ou faça a
   primeira abertura).{~ No Android, para os SMS, deixe o Erevos ser também lá o app de SMS.} Depois, em **Configurações**
   → **Dados e dispositivos** → **Backups**, toque em **Restaurar um backup** e escolha o arquivo, ou em **Restaurar de
   um servidor** e dê o endereço, o nome de usuário e a senha do servidor; digite a senha do backup e diga que sim. O
   Erevos abre como o celular antigo estava, com as mesmas senhas. No app web a linha diz **Estou vindo de outro navegador ou celular**, veja [Em outro navegador](#another-browser).
6. **No celular novo, configure de novo o que é do celular:** **Permissões** abre para o que o Android deve permitir.
   Depois ative de novo a digital ou o rosto (veja [Bloqueio com senha](#lock)), escolha de novo a pasta dos backups
   automáticos em **Backups**, e o chip de cada número{+, e entre no Matrix com a chave de segurança dele}.
7. **No celular antigo, apague o Erevos:** quando o celular novo mostrar as suas conversas e as mensagens novas
   chegarem lá, toque em **Apagar tudo agora** em **Configurações** → **Privacidade e segurança** → **Botão de
   pânico**. Não em **Apagar-me de todos os lugares**: isso apaga as filas dos servidores que o celular novo lê.

- **Um celular de cada vez:** os dois celulares leem as mesmas filas dos servidores, e uma mensagem vai para o que a pegar
  primeiro, então o outro nunca a recebe. Deixe o antigo fechado a partir do backup, e apague-o no fim.{~ Até lá, não apague nenhum arquivo da Coleção dele: ele sairia também do servidor da Coleção, e o celular novo pode tê-lo só lá.}
- **Seus contatos:** cada espaço mantém o seu servidor, o seu token e o seu servidor de casa, então não há nada para digitar
  de novo nem convite para pedir. Seus contatos escrevem para você como antes.
- **Conversas ocultas:** cada lugar oculto vem com o backup, cada um com o seu PIN, e nada no celular novo diz que
  existe algum, veja [Conversas ocultas](#hidden).
- [+] **Matrix, XMPP e Nostr:** uma chave Nostr continua como estava, uma conta XMPP como um novo dispositivo dela mesma, e
  o Matrix entra de novo como novo dispositivo, com a chave de segurança dele abrindo as mensagens de antes, veja
  [Backups](#backup).
- **Dispositivos conectados:** no celular novo, em **Configurações** → **Dados e dispositivos** → **Dispositivos
  conectados**, toque em **Pedir para conectar de novo** para cada computador ou navegador que ainda é seu, depois em
  **Conectar de novo** nele: ele mantém as conversas dele, sem código para ler. Os dispositivos de um lugar oculto, de
  dentro desse lugar. Um dispositivo com um {=Erevos} mais antigo: toque nele em **Desconectar este dispositivo**, depois
  conecte-o ao celular novo como na primeira vez. Veja [Backups](#backup).
- [~] **A Coleção:** vem nos arquivos do backup. Uma deixada fora dos backups vem só do servidor WebDAV dela, cada arquivo
  quando é aberto; uma sem nenhum dos dois fica no celular antigo, e o apagamento a elimina.
- **{~Módulos e configurações:** os módulos ativados, o|Configurações:** o} idioma e as outras configurações vêm com o backup. O que o
  Android guarda para cada celular fica lá, como o que ele deixa o Erevos fazer{~; o histórico de chamadas e os números
  bloqueados dele vêm também com **Incluir as chamadas nos backups** ligado}.
- **Um arquivo faltando:** se um arquivo do backup faltar ou estiver danificado, o Erevos diz qual e não muda nada, a
  não ser que você escolha restaurar o resto sem ele: então as conversas mostram as fotos que ele tinha como não estando neste celular.
- **Se o celular antigo se perdeu:** restaure o seu backup mais novo no celular novo assim que puder, também do seu
  servidor, depois toque em **O celular antigo foi perdido** em **Backups**, para ele não ler mais nada seu nos
  servidores. Se você perdeu a senha do backup, os amigos que têm as partes dela podem devolvê-la, veja
  [Partes do backup com amigos](#backup-pieces).

**Por quê:** o Erevos não guarda nada seu em um servidor que possa devolvê-lo, então nenhuma conta leva as suas
conversas para um celular novo. Um só backup, selado com a própria senha, leva tudo, e só você pode abri-lo.

## Em outro navegador {#another-browser}

O app web guarda o seu Erevos no único navegador em que foi aberto. Outro navegador, ou o mesmo em outro
dispositivo, começa vazio, e nada vem sozinho. Como ele vem depende de onde o seu Erevos está.

**O navegador está conectado ao seu celular.** O seu Erevos está no celular, e o navegador é um dos dispositivos
conectados a ele:

1. No navegador novo, abra o endereço e toque em **Conectar ao meu celular**, ao lado de **Já tenho Erevos no meu
   celular**. Escaneie o código com o celular e, para todo o histórico, escolha **Todas** e **Fotos e arquivos
   também**.
2. No celular, em **Configurações** → **Dados e dispositivos** → **Dispositivos conectados**, toque em
   **Desvincular** abaixo do navegador antigo.

**O app web é o seu próprio Erevos**, como num iPhone sem celular ao lado. Um backup o leva:

1. No navegador antigo, em **Configurações** → **Dados e dispositivos** → **Backups**, toque em **Fazer um backup**.
   Guarde o backup e cada arquivo cujo nome começa como o dele. Um backup no seu servidor não precisa ser copiado, se
   esse servidor deixar o app web chegar até ele. A partir daí, não abra o Erevos no navegador antigo.
2. No navegador novo, abra o endereço. Na primeira abertura toque em **Trazer para cá**, ao lado de **Estou vindo de
   outro navegador ou celular**, depois em **Abrir Backups** e **Restaurar um backup**: escolha o backup e depois
   todos os arquivos dele, ou toque em **Restaurar de um servidor**. Digite a senha do backup e diga que sim. O
   Erevos abre como estava, com as mesmas senhas.
3. No navegador antigo, quando o novo mostrar as suas conversas e as novas mensagens chegarem lá, toque em **Apagar
   tudo agora** em **Configurações** → **Privacidade e segurança** → **Botão de pânico**. Não em **Apagar-me de todos
   os lugares**: isso apaga as filas do servidor que o navegador novo lê.

- **Primeiro a impressão digital:** para comparar a impressão digital da chave de publicação antes de digitar a senha
  do backup, toque em **Começar**, confira-a em **Configurações** → **Privacidade e segurança** → **Este app web**
  (veja [Num iPhone, pelo navegador](#iphone)) e depois restaure em **Backups**.
- **Um lugar de cada vez:** o navegador antigo e o novo leem as mesmas filas do servidor, como dois celulares, veja
  [Mudar para um celular novo](#new-phone).
- **De um celular:** um backup feito num celular é restaurado no navegador do mesmo jeito.

**Por quê:** o que um navegador guarda é só daquele navegador, e o Erevos não guarda nada seu num servidor que
pudesse devolvê-lo. Então ou o celular o dá ao navegador novo, ou um backup o leva.

## SOS {#sos}

Quando você precisa de ajuda, o Erevos pode avisar os contatos escolhidos antes, em **Configurações** → **Privacidade
e segurança** → **SOS**; a mesma tela também abre a partir de **SOS** no menu **⋯** da tela inicial, logo abaixo do
botão de pânico.

1. **Quem o recebe:** toque nos contatos, até 10. Só aparecem os contatos deste espaço, nunca os de uma conversa
   oculta.
2. **O que diz:** as suas palavras, ou **SOS: preciso de ajuda.** se deixar vazio; e **Com onde estou**, no Android,
   envia também onde está o telefone. Ao escolher, o Android pergunta uma vez se o Erevos pode ver onde o celular
   está.
3. **Contagem antes de enviar:** 5, 10 ou 15 segundos.
4. **SOS:** toque no botão vermelho. A contagem começa, com **Cancelar**, enquanto o telefone procura onde você está; no
   fim as suas palavras vão para cada um como uma mensagem da conversa, criptografada de ponta a ponta, com o lugar num
   mapa e também em palavras, para um Erevos anterior ou LoRa{~ ou SMS}. Se o lugar não for encontrado em mais alguns
   segundos, vai sem ele, e diz isso.

- **Onde não há caminho:** espera nessa conversa, como qualquer mensagem, e vai sozinho assim que o servidor, um
  telefone próximo ou LoRa{~ ou SMS} o puderem levar. A tela diz para quantos saiu e para quantos ainda espera.
- **Nunca sozinho:** só o seu toque o envia, e não vai para mais ninguém. Em perigo, ligue primeiro para o 112 se puder.
- **Só Cancelar o interrompe:** depois de tocar, sair da tela não interrompe a contagem; se o Erevos sair da frente ou
  for bloqueado durante ela, o SOS vai na hora, com onde você está se o celular encontrou até então. O bloqueio espera
  até 15 segundos para que ele saia antes, também pelo servidor; o que não saiu até lá sai no próximo desbloqueio.
- **Quando um SOS chega para você:** no Android ele toca como um alarme, mesmo com o toque no silencioso, e aparece
  sobre outros apps; bloqueada, a tela diz só que alguém precisa de você. Para ouvi-lo também no Não perturbe, deixe-o
  passar uma vez: **Configurações** do Android → **Apps** → **Erevos** → **Notificações** → **Erevos: alguém precisa
  de você** → **Ignorar Não perturbe**. Um vindo do contato de uma conversa oculta não toca alarme. O seu SOS só toca
  assim no celular da outra pessoa se o {=Erevos} dela for novo o bastante, e no máximo uma vez por minuto para o
  mesmo contato.
- **Pela senha de pânico:** uma [senha de pânico](#panic) definida com este espaço aberto também envia este SOS, em
  silêncio, antes de o Erevos se apagar.

**Por quê:** numa emergência não há tempo para abrir cada conversa e escrever. Os contatos são escolhidos com calma
antes, e um toque faz o resto.

## Interruptor de pessoa em perigo {#dead-switch}

Palavras suas vão sozinhas para os contatos que você escolher se você não abrir o Erevos pelo tempo que escolher.
**Configurações** → **Privacidade e segurança** → **Interruptor de pessoa em perigo**.

1. **Quem recebe:** toque nos contatos, até 10. Só aparecem os contatos deste espaço, nunca os de uma conversa oculta.
2. **O que diz:** as suas palavras, ou as de costume, que dizem que você não pôde abrir o Erevos; **Com onde estou
   agora** acrescenta onde o celular está quando você configura.
3. **Se eu não abrir o Erevos por:** 6 ou 12 horas, 1, 2 ou 3 dias, ou uma semana. Depois **Configurar**.

- **Como vai:** cada um recebe uma mensagem de segurança na conversa (veja Enviar mais tarde), criptografada de ponta
  a ponta e guardada pelo servidor, que a envia sozinho na hora dela, mesmo com este celular perdido, quebrado ou
  desligado. Cada vez que você abre o Erevos além da senha, ela é adiada outro tanto. Enquanto o servidor não a
  guardar, ela não pode sair sem este celular: a tela diz isso.
- **Parar:** apague-a numa conversa, ou toque em **Parar tudo** nesta tela.
- **Apagar também este celular:** desligado, a menos que você escolha 24, 48 ou 72 horas ou uma semana, depois de um
  aviso. Então, se o Erevos não for aberto além da senha por esse tempo, em qualquer espaço, ele se apaga neste
  celular na próxima vez que iniciar, antes da senha: cada espaço, cada conversa{~, a Coleção} e as chaves. Só um backup
  traz algo de volta, e um celular desligado, uma viagem sem abrir o Erevos ou uma senha esquecida também o apagam.
  Não vai para os backups nem para um celular para o qual você mudar. Quem ler o armazenamento deste celular poderia
  saber que esse tempo está configurado, não por qual espaço.
- **O que conta como abri-lo:** o Erevos aberto depois da senha e a tela dele tocada, também sem internet, em
  qualquer espaço. Também é verificado quando a tela da senha volta a aparecer. Um telefone com o relógio errado,
  adiantado, pode apagar-se mais cedo.
- **Parar tudo** para cada mensagem de segurança à espera neste espaço, também as definidas numa conversa.

**Por quê:** se algo acontecer com você, ou tomarem o seu celular, as pessoas que você escolheu ficam sabendo sem que
ninguém precise fazer nada.

## Botão de pânico {#panic}

Quando você está em perigo, o Erevos pode se apagar na hora, em **Configurações** → **Privacidade e segurança** →
**Botão de pânico**: toque em **Apagar tudo agora** e confirme com **Apagar**. No Android, no app web, num computador e
no Sailfish OS.

Para achá-lo rápido numa emergência, ele também é o primeiro, em vermelho, no menu **⋯** da tela inicial, e manter o
cadeado do topo da tela inicial pressionado o abre na hora. Um toque no cadeado ainda bloqueia; só mantê-lo pressionado
abre o botão de pânico, e ali **Apagar tudo agora** ainda pergunta mais uma vez.

- **O que é apagado:** cada espaço com suas conversas ocultas, com seus contatos, mensagens, fotos, arquivos e chaves;
  o bloqueio e suas senhas; {+as contas de Matrix, XMPP e Nostr e }os tokens do servidor; as configurações e a senha dos
  backups automáticos, e do servidor deles. No Android, o Erevos depois se fecha e da próxima vez abre como
  recém-instalado. Com **Também os backups automáticos em** escolhido, os arquivos de backup de lá são apagados
  primeiro.
- **O que fica:** o que o Erevos não alcança: backups que você copiou para outro lugar ou enviou a um servidor (a senha
  deles ainda os protege), o que o servidor guarda para você até expirar, e o que seus contatos têm.
- **Também nos celulares deles:** escolha ali as conversas cujas mensagens também são apagadas do outro lado. Quando
  **Apagar tudo agora** apaga, o Erevos primeiro pede aos celulares desses contatos que apaguem as mensagens da conversa
  deles com você, como faz **Apagar mensagens** → **Os dois celulares**, e espera por isso no máximo alguns segundos. Um
  celular desligado as apaga na próxima vez que o {=Erevos} dele consultar o servidor. Sem caminho até o servidor nesse
  momento, o pedido não vai e não é tentado de novo. A senha de pânico também pede, com o que foi preparado para ela
  (veja Senha de pânico abaixo); um app de pânico não. Conversas ocultas não podem ser escolhidas.

1. **Por um app de pânico:** no Android, um app de pânico como o Ripple apaga os apps que você escolher com um só
   gesto. Instale um e escolha o Erevos nele: o Erevos abre esta tela, depois da senha dele, e pergunta. Toque em
   **Dizer sim**.
2. **Só esse app:** só o app a que você disse sim pode apagar o Erevos, e só enquanto **Um app de pânico pode apagar o
   Erevos** estiver ligado. O Erevos confere o nome do app e a assinatura dele: outro app, ou o mesmo nome instalado de
   novo por outra pessoa, não consegue. Uma atualização do app que passa a uma chave nova do jeito que o Android permite
   (rotação de chave) continua de confiança. **Parar de confiar** encerra isso.
4. **Quando o Erevos recusou:** se o app de confiança pediu para apagar com o interruptor desligado, ou assinado com
   outra chave, esta tela avisa em vermelho, com o dia e a hora. Quando o app está assinado com outra chave, **Confiar
   em … como está agora** volta a confiar nele: diga sim só se você mesmo o atualizou.
3. **Depois de apagar:** o app de pânico também é esquecido: diga sim a ele de novo quando configurar o Erevos outra
   vez.

- **Num computador e no Sailfish OS:** não há app de pânico, só **Apagar tudo agora**, com **Também os backups
  automáticos em** a pasta deles, se você escolher. Num computador, o Erevos depois começa de novo como recém-instalado;
  no Sailfish OS, ele se fecha. O item do chaveiro para o Erevos fica num computador, mas o que ele selava sumiu, então
  não abre nada.
- **O que ele não pode esconder:** no telefone, sem a senha, ainda dá para ver que o Erevos está instalado e que um
  app de pânico pode apagá-lo, mas não o que havia nele.
- **Avisar outros apps (Android):** em **Avisar outros apps** você escolhe os apps que o Erevos avisa ao apagar, como
  um app de pânico, pelo botão, pela senha de pânico ou por um app de pânico. Cada um pergunta antes se o Erevos pode.
  O Fasouli então se bloqueia: fecha e pede de novo o seu bloqueio ao abrir.

**Por quê:** numa fronteira ou numa prisão pode não haver tempo de abrir cada conversa. Um toque, ou o gesto de um app
de pânico, não deixa nada para abrir.

### Senha de pânico

Com o bloqueio com senha ativado, a mesma tela oferece uma **Senha de pânico**: uma senha própria que, digitada na
tela de bloqueio, apaga o Erevos como **Apagar tudo agora**. No Android, no app web, num computador e no Sailfish OS.

1. Toque em **Definir a senha de pânico**, digite-a duas vezes (pelo menos 4 caracteres) e toque em **Salvar**. Ela
   precisa ser diferente de todas as senhas dos seus espaços: o Erevos recusa uma que abra um espaço, e a senha de
   nenhum espaço poderá se tornar ela depois.
2. Digitada na tela de bloqueio, ela mostra **Senha incorreta**, como qualquer senha errada, e o Erevos apaga tudo na
   hora. No Android, o Erevos depois se fecha e da próxima vez abre como recém-instalado, e os backups automáticos na
   pasta deles também são apagados quando **Também os backups automáticos em** está ligado em **Por um app de
   pânico**; em outros lugares eles ficam.
3. **Desativar a senha de pânico** faz dela de novo só uma senha errada. Defini-la de novo substitui a anterior.
   Desativar o bloqueio com senha também a desativa.

- **Nada a mostra:** o Erevos guarda um lugar para uma senha de pânico desde a primeira vez que inicia, aleatório até
  que uma seja definida e com a mesma forma depois, e o confere com toda senha digitada na tela de bloqueio, do mesmo
  jeito e pelo mesmo tempo. Então nem o que o celular guarda nem o tempo de uma conferência mostram se há uma
  definida, e esta tela também não pode dizer: se você não tem certeza, defina-a de novo.
- **Só na tela de bloqueio:** digitada em qualquer outro lugar onde o Erevos pede uma senha, ela é só uma senha
  errada. Os backups a guardam como estava quando foram feitos. Enquanto tentativas erradas fazem a tela
  de bloqueio esperar (veja [Bloqueio com senha](#lock)), ela também espera.
- **O que ela envia primeiro:** antes de apagar, envia em silêncio, no máximo por alguns segundos, o que o espaço
  aberto quando você a definiu preparou para ela enquanto você o usava: seu [SOS](#sos), com onde o Erevos encontrou
  você pela última vez nas últimas 6 horas, se encontrou, e os pedidos para apagar as conversas escolhidas em **Também
  nos celulares deles**. Um espaço bloqueado não pode enviar nada, então os criptografa antes, a cada 12 horas
  enquanto você o usa e de novo quando você os muda, gastando a cada vez uma chave de mensagem de cada uma dessas
  conversas. Todo espaço faz o mesmo, seja dele a senha de pânico ou não, então isso também não mostra nada. Com o
  Erevos bloqueado o Tor não roda, então num espaço que passa pelo Tor, e em conversas com **Pelo Tor**, não envia
  nada. O SOS diz quando o celular estava onde diz.

**Por quê:** alguém pode obrigar você a abrir o Erevos. Com uma senha de pânico você pode parecer dar a sua, e o que a
pessoa veria já sumiu antes de a tela mudar.

## Apagar-me de todos os lugares {#forget}

Quando você quiser que sumam os dados que os servidores guardam sobre você, em **Configurações** → **Privacidade e segurança**
→ **Apagar-me de todos os lugares**: toque em **Apagar-me de todos os lugares** e diga sim duas vezes. Seu celular mantém tudo o
que tem; este não é o [Botão de pânico](#panic), que apaga o celular.

- **O que some:** cada fila que este espaço tem nos servidores, com as mensagens que esperam nela: a sua, a que seu link de contato
  nomeia, as dos seus grupos, as dos seus contatos, a do seu servidor de casa, {+as dos avisos do Matrix e do XMPP, }as portas dos seus
  grupos públicos e as dos seus dispositivos vinculados. Também as mensagens que um servidor guarda para enviar depois, os arquivos
  que chegaram e esperam nele, e os convites que você fez e ninguém usou. As conversas ocultas que recebem mesmo fechadas vão com
  o espaço; as outras quando você as abrir com o espaço parado. As listas da tela deixam de fora as conversas ocultas, para nunca
  mostrar que existem. O Erevos também pede a cada servidor do Nostr que esqueça as chaves em que suas conversas leem (um
  pedido para desaparecer, NIP-62): pelo Tor quando o Tor está ativado, direto quando está desativado. Com o Tor ativado
  mas ainda não pronto, o Nostr não é consultado; espere até estar e apague de novo.
- [+] **Matrix, XMPP, Nostr:** com **Sair também do Matrix e do XMPP e apagar a conta Nostr criada aqui**, essas contas saem daqui.
  As contas continuam nos servidores delas, que são delas, não do Erevos. Uma conta Nostr que você trouxe de outro app fica como está.
- **O espaço fica parado:** não recebe nem envia nada, para que nenhuma fila seja refeita logo em seguida (o Erevos refaz sozinho
  uma fila perdida). **Iniciar de novo** encerra isso: filas novas são criadas, como quando um servidor as perdeu, e seus contatos são
  avisados em silêncio. Dê a eles também um novo link de contato, porque os antigos nomeiam filas que não existem mais.
- **O que não alcança:** os celulares dos seus contatos, servidores do Nostr que não fazem o que lhes é pedido{- e}{+,} arquivos que você
  enviou por um servidor de arquivos{+ e os servidores Matrix e XMPP}. A tela lista o que foi apagado, o que já não existia e o que
  não foi alcançado; **Apagar de novo** tenta o resto.

**Por quê:** um servidor, mesmo de confiança, é um lugar que guarda algo sobre você. Este é o único toque que leva tudo de volta sem
apagar o celular, para quando você deixa um servidor ou fecha um capítulo da vida.

## Conversas importadas {#import}

As suas conversas antigas do Telegram e do WhatsApp podem vir para o Erevos, para leitura, com as fotos, vídeos,
mensagens de voz e arquivos delas, e as do Viber com as palavras. Elas ficam neste celular, seladas no espaço para onde
você as traz, e não vão para ninguém, a não ser que você compartilhe uma com a pessoa com quem ela foi (abaixo).

Primeiro exporte a conversa do outro app:

- **WhatsApp:** abra a conversa, depois **Mais**, **Exportar conversa**, **Anexar mídia**, e salve o .zip no
  celular. **Sem mídia** traz só as palavras.
- **Telegram Desktop:** **Exportar histórico do chat**, formato **JSON**, com as fotos, vídeos, mensagens de voz e
  arquivos que você quiser. Depois faça um .zip da pasta que ele criou (no Windows: clique com o botão direito nela,
  **Enviar para**, **Pasta compactada (zipada)**) e copie o .zip para o celular. **result.json** sozinho traz só as
  palavras.
- **Viber:** o próprio Viber não exporta conversas. No Android, o app **Backup Text for Viber** salva uma como
  arquivo .html: copie-o para o celular. Só as palavras vêm, com os emoticons do Viber como emoji. As suas próprias
  mensagens ali não têm nome, então vêm como **Eu**, já escolhido como você. Mensagens de um dia antes de o Viber
  existir, como 1970, são de um celular cujo relógio estava errado: elas vêm sem hora.

Depois:

1. No Erevos, abra **Configurações** → **Dados e dispositivos** → **Conversas importadas** e toque em **Importar um
   arquivo**, depois escolha o arquivo.
2. O Erevos diz o que encontrou, com quantas fotos e arquivos e o tamanho deles juntos. Toque no seu próprio nome,
   para que as suas mensagens apareçam à direita, e toque em **Guardar**. Os arquivos chegam um depois do outro, e ele
   diz quantos e que parte deles já chegou. **Cancelar** interrompe então, e não guarda nenhum deles.
3. Apague você mesmo o arquivo exportado do celular: o Erevos guarda uma cópia selada própria, mas o arquivo que você
   salvou não é selado.

Para continuar a conversa no Erevos, a outra pessoa também precisa do {=Erevos}:

1. Com **Adicionar um contato**, adicione-a como contato pelo servidor, como em [Conversar por um servidor](#relay).
2. Abra a conversa importada, toque em **Continuar no Erevos** e escolha a pessoa.
3. A conversa dela agora mostra as mensagens antigas antes das novas, como se sempre tivessem estado no Erevos: em
   balões, por dia, com os horários, e **Continua no Erevos** entre elas e as novas. **Abrir a conversa** leva você
   até lá, e um contato que você não nomeou recebe o nome da conversa importada.

**De dentro da conversa:** a conversa de um contato tem **Conversas importadas** nos **Detalhes** dela, acima de
**Privacidade**. **Importar uma conversa aqui** traz um arquivo direto para essa conversa, sem passar pelas
**Configurações**: quando o arquivo contém várias conversas, como uma exportação do Telegram de todas elas, ele
pergunta qual continua aqui, e sugere a mais longa. Cada conversa importada que continua ali é listada com três
botões:

- **Só na conversa** a tira de **Configurações** → **Dados e dispositivos** → **Conversas importadas**: ela só
  aparece naquela conversa, como se sempre tivesse estado ali. Uma conversa trazida pelos detalhes da conversa fica
  assim desde o início. **Mostrar também em Conversas importadas** a põe de volta na lista, e a própria lista também,
  quando aquele contato não existe mais.
- **Desvincular** faz com que ela pare de aparecer na conversa; ela fica em **Conversas importadas**, para ler ou
  para continuar com outra pessoa.
- **Apagar** a apaga do celular, com as fotos e os arquivos dela, depois de perguntar.

**Por quê:** uma conversa antiga pertence à pessoa com quem ela foi, então ela é trazida, guardada e apagada onde você
fala com essa pessoa, e a lista nas **Configurações** guarda só o que não tem outro lugar para ir. Nada dela sai do
celular, a não ser que você a compartilhe.

- **Fotos, vídeos, mensagens de voz e arquivos** vêm de um .zip, cada um selado neste espaço como um arquivo numa
  conversa. As fotos aparecem na conversa conforme você rola até elas, e as figurinhas como figurinhas; toque numa
  foto ou num arquivo para vê-lo sozinho e **Salvar**. Mensagens de voz e músicas tocam ali mesmo na conversa com um
  toque; um vídeo toca no próprio app do celular depois de salvo. Segure uma mensagem importada para **Copiar** ou
  **Abrir** o arquivo dela. **Buscar nesta conversa** também encontra as mensagens importadas. Arquivos com mais de
  4 GB, e os que a exportação não contém, ficam para trás, e a conversa diz onde havia um.
- **Espaço no celular:** enquanto um .zip chega, o celular precisa de cerca do dobro do tamanho dele livre, pois o
  Erevos lê uma cópia dele e guarda os arquivos selados. Os arquivos importados também estão nos backups, como os
  outros arquivos.
- **Só para ler:** as mensagens importadas não são enviadas como mensagens, então o outro celular só as tem se você
  compartilhar a conversa com ele. O Erevos não tem como mostrar quem realmente as escreveu.
- **Avisos e chamadas** do outro app ficam de fora, e a conversa diz quantos.
- **Nas conversas ocultas** também: nos **Detalhes** de uma conversa oculta, **Importar uma conversa aqui** guarda a
  conversa com aquela posição, criptografada com a chave dela, e a mostra só naquela conversa, nunca em
  **Configurações** → **Dados e dispositivos** → **Conversas importadas**; ali ela só pode ser apagada. Uma conversa
  movida para as conversas ocultas leva junto as conversas importadas nela, guardadas só nela ali, e as traz de volta
  se voltar.
- **Apagar mensagens** numa conversa deixa as importadas: apague-as nos **Detalhes** da conversa, em **Conversas
  importadas**, ou em **Configurações** → **Dados e dispositivos** → **Conversas importadas**.

**Compartilhe com essa pessoa:** a pessoa com quem uma conversa importada continua também pode tê-la. Nos **Detalhes**
da conversa com ela, em **Conversas importadas**, toque em **Compartilhar com** e o nome dela; em **Configurações** →
**Dados e dispositivos** → **Conversas importadas**, uma conversa que continua com alguém tem o mesmo botão, que abre a
conversa com essa pessoa. O Erevos diz quantas mensagens e quantos MB vão, e pergunta antes. Depois todas as conversas
importadas com ela vão juntas, seja qual for o tamanho, cada mensagem com cada foto, vídeo, mensagem de voz e arquivo
guardado, só para ela, criptografadas de ponta a ponta pelo seu servidor, e a conversa diz que você a compartilhou.

- **Do lado dela** não há nada a fazer: o {=Erevos} dela guarda as mensagens na hora, diz na conversa quem as compartilhou,
  de onde e quantas, e as mostra antes das novas, só para ler, como uma conversa importada. As fotos e os arquivos vão
  chegando aos poucos, e embaixo dessa linha diz quantos chegaram, **Arquivos: 3 de 10**. Os lados se invertem: o que
  você escreveu aparece como seu, à esquerda dela, e numa conversa a dois o que ela escreveu aparece como dela, à
  direita; num grupo, cada um mantém o nome. Fica só na conversa de vocês lá, e ela pode apagá-la nos **Detalhes** dela.
  Os dispositivos conectados dela guardam só as mensagens.
- **Compartilhada de novo**, ela toma o lugar da cópia que havia, então nunca está lá duas vezes. Uma conversa que
  alguém compartilhou com você não é compartilhada adiante.
- **Só com ela:** só com um contato do Erevos com quem a conversa continua, nunca com um grupo, e não pode ser
  encaminhada. Nas conversas ocultas funciona igual, e do lado dela fica no lugar onde a conversa de vocês está, também
  nas ocultas.
- **Em rodadas:** as fotos e os arquivos vão depois das mensagens, algumas dezenas de MB por vez: cada rodada espera no
  seu servidor até o celular dela pegá-la e apagá-la lá, e então vai a próxima. Assim vai uma conversa de qualquer tamanho,
  cada arquivo de até 4 GB, e ela precisa de pouco do espaço do servidor, que outros arquivos dividem; quando o servidor está
  cheio, o Erevos espera e pede de novo, um pouco mais tarde a cada vez. Continua sempre que os dois celulares estão com
  o Erevos rodando, também depois de um ficar desligado ou offline por um tempo; uma rodada não pega em 12 dias é posta
  de novo no servidor antes de expirar. Um arquivo apagado deste celular desde então é citado como um que ficou para trás.
- **Até onde foi** aparece embaixo da sua linha na conversa, **Compartilhando, 40%**. Toque nela para **Parar de
  compartilhar**: o que espera no servidor é tirado, e o {=Erevos} dela apaga o que chegou. Se ela apagar as conversas, para
  do mesmo jeito.
- **De um servidor do qual o {=Erevos} deles não pega sozinho**, as conversas esperam do lado deles um toque na linha; então
  ela diz até onde chegaram, **Chegando, 40%**, e a sua linha diz **Compartilhando · o telefone de lá está recebendo**. Se
  não deu para pegar, os dois celulares dizem e o deles vibra duas vezes: eles tocam para tentar de novo. Pegá-las de lá
  sem Tor mostra a esse servidor o endereço de internet deles, e o {=Erevos} avisa antes.
- **Um Erevos anterior** recebe um arquivo no lugar, **Conversa de Telegram.json**, com as mensagens dentro como texto,
  e nenhuma das fotos e dos arquivos.

> O arquivo das conversas importadas cresce com o que você traz, então o tamanho dele diz mais ou menos quanto foi
> importado, mas não para qual espaço.

## Aparência {#appearance}

A **Aparência** segue o Fasouli e o site do LPHL. Fica em **Configurações** → **Aparência**, em partes que abrem
cada uma sozinha: **Estilo e cores** (o acabamento, o vidro, o estilo, o tema, as cores e o texto em áreas coloridas
abaixo, com a **Prévia**), **Papel de parede**, **Mensagens**, e no Android **Ícones do launcher** e **Widget**.

| Configuração | Opções |
| --- | --- |
| **Acabamento** | **Plano**, ou **Glass** como em lphl.nekten.eu. O vidro vem em dois tipos: **Painéis** (cada cartão um painel de vidro sobre o papel de parede) e **Um painel** (cada tela sobre um único painel fosco). |
| **Estilo** | **Classic** (o escuro e dourado do Erevos), **Modernist** (Inter Tight), **Nocturne** (sempre escuro, com as próprias cores), **Neon** (LEDs ciano e magenta que brilham, sobre uma grade que corre até um sol poente), **Matrix** (verde sobre preto em fonte monoespaçada, com código chovendo atrás), **Paper** (azul de caneta-tinteiro sobre creme, numa fonte serifada, sobre linhas pautadas com uma margem vermelha), **Aurora** (violeta sobre quase branco, suave e arredondado, sobre manchas de luz menta, lilás e pêssego), **Material You** (as próprias cores do celular, no Android 12 e posteriores) e **Personalizado** (o seu próprio fundo e destaque). |
| **Tema** | **Sistema**, **Claro** ou **Escuro**. Nocturne, Neon e Matrix são sempre escuros, Paper e Aurora sempre claros, e Personalizado é claro ou escuro conforme o fundo dele. O Material You o segue. |
| **Cores** | As do próprio estilo, uma das doze paletas do LPHL, ou **Minha cor**. Escolher uma paleta num estilo com cores próprias volta ao estilo escolhido antes. |
| **Personalizado** | Com **Personalizado** escolhido: o **fundo** dele (oito claros, oito escuros) e o **destaque** dele. O texto e as superfícies são feitos a partir do fundo, e cada cor é verificada para ser legível sobre ele. **Prontos** mostra cada estilo e cada aspeto pronto como um cartão, com as suas cores e uma linha sobre ele, e se segue o Tema. Além dos estilos: **Offset** (papel quente liso com laranja; chamava-se Papel quente), **Riso**, **Kraft** e **Papel de jornal**, lisos como impressos, cada um com o seu próprio papel escuro à noite; **Cianotipia**; e quatro numa só cor, como terminais: **Amber**, **Frost**, **E-ink** e **Quarto vermelho**. Um toque põe Personalizado com o seu fundo e destaque, as letras, os balões e o papel de parede; tudo pode ser mudado depois. **Rostos das pessoas** e **Rostos dos grupos** tomam cada um uma forma: Círculo, Quadrado arredondado, Quadrado ou Folha (no início pessoas redondas e grupos em quadrados arredondados). Uma conversa noutra rede (Matrix, XMPP, Nostr{~, SMS}) tem a mesma cara, com as mesmas cores e a mesma forma, e um pequeno sinal da rede no canto. Na lista de conversas as horas e os títulos das secções vêm em pequenas letras de máquina de escrever, uma conversa não lida tem uma barra fina do destaque à esquerda, e o cadeado do ecrã inicial toma a cor do destaque. |
| **Texto em áreas coloridas** | **Branco**, **Como a paleta**, ou **Minha cor**. |
| **Tipo de letra** | As letras de todo texto: **A do estilo**, **A do telefone**, **Com serifa** (pequenos traços nas pontas das letras, como nos livros) ou **Monoespaçada** (cada letra com a mesma largura, como numa máquina de escrever). **Estreitas** põe todo o texto em letras estreitas e **Redondas** em redondas. Por baixo, **Peso dos nomes**, **Peso dos títulos** e **Peso do texto** escolhem cada um o peso desse tipo de texto, ou deixam-no como o estilo o tem. |
| **Vista de leitura fácil** | A primeira em Aparência, para quando o ecrã é difícil de ver: letras maiores, cores fortes em que cada texto tem contraste de 7:1 ou mais e cada contorno se vê, sem vidro, papel de parede, desfoque ou movimento. Enquanto está ligada vale sobre as opções abaixo, guardadas para quando a desligar. Dentro dela: letras próprias fáceis de ler, três tamanhos de letra (o botão escolhido tem um ✓), «Contraste mais forte» para letras em preto ou branco puro, e «Sem efeitos de movimento nem desfoque», ligado desde o início. Se o teu telemóvel mostra letras grandes, o ecrã inicial propõe-na uma vez. Nela a barra de baixo tem {~quatro botões (Mensagens, Chamadas, Contactos, Mais; em «Mais» a Coleção, os Dispositivos, as Definições e o guia)|três botões (Mensagens, Contactos, Mais; em «Mais» os Dispositivos, as Definições e o guia)}, cada botão tem pelo menos 56 dp e nenhum botão é só um símbolo: a palavra fica por baixo. Como o resto da aparência, vai para os teus dispositivos ligados quando partilham definições. O ecrã inicial mostra então em cima uma placa «Mensagens» com o que é novo e de quem, os botões «Escrever» e «Buscar», por baixo as tuas conversas fixadas como «Pessoas favoritas» com caras grandes; uma conversa com algo novo fica numa moldura com a última mensagem inteira, e as lidas seguem sem moldura. Numa conversa, todas as mensagens começam à esquerda: as dos outros numa caixa com moldura, as tuas com uma linha à esquerda, e por cima de cada uma quem a escreveu e quando, «Anna, 15:10», e nas tuas onde está, em palavras: «Aguarda aqui», «Enviada», «Chegou», «Lida». Uma mensagem de voz mostra «▶ Ouvir» e quanto dura. Em cima, a conversa diz «Voltar» e «Ligar» em palavras; as videochamadas estão nos detalhes da conversa. «Perguntar antes de ligar», ligado desde o início, pergunta «Ligar a Anna?» antes de uma chamada tocar. Quando nada leva as mensagens, uma linha por cima do campo diz isso: escreves como sempre, e seguem assim que houver ligação. {~Em Chamadas, as perdidas de hoje ficam à parte no topo, cada uma com um grande «Ligar de volta a Anna»; cada chamada diz o seu tipo numa palavra junto à sua seta, «Chamada recebida», «Chamada realizada», «Chamada perdida», com um botão «Ligar» em palavras.} Uma chamada a tocar mostra «Atender» cheio e grande, e bem abaixo «Recusar», só com moldura; um toque cada. No início o cadeado fica dentro da placa, ao lado do nome: «Bloqueio». {~Sob a placa, uma linha tem «Serviços» e, quando há algo, «Lixeira». }«Lembrete», «Convidar alguém», o botão de pânico e o que o ⋯ do início contém ficam em «Mais». Os Caminhos e a linha sobre o recebimento não aparecem enquanto tudo vai bem; quando algo vai mal, um cartão diz o quê, com «Corrigir». O que foi lido fica sob «Hoje», «Esta semana» e «Mais antigas». Uma conversa com um contato lê-se como um fio: a hora numa coluna à esquerda, uma linha para baixo com um ponto para cada mensagem, cheio para as suas e vazio para as do outro, e acima de cada uma quem a escreveu; uma mensagem que desaparece mostra uma barra que se esvazia e «Desaparece em 58 segundos»; sob o nome de um contato verificado pessoalmente está escrito «Contato verificado». No topo de uma conversa, o nome e como a conversa está protegida têm toda a largura, e as chamadas e **Detalhes** ficam numa linha própria por baixo; em baixo o campo tem toda a largura, e **Anexar**, **Figurinha**, **Temporária** e o microfone ficam por baixo. Uma palavra sob um botão nunca é cortada ao meio: fica menor até caber. Enquanto está ligada, a Aparência mostra só o que ainda muda (o tema, os rostos, o tamanho do texto das mensagens, a barra, os ícones, o widget e a vibração) e diz que o resto espera; uma conversa não tem então aspeto próprio. |
| **Início e conversas** | Em **Ecrã inicial**, **Lista** ou **Mapa de pessoas**; em **Conversas**, **Balões** ou **Fio**, cada um um cartão com uma pequena imagem. O mapa de pessoas põe quem falou contigo há pouco mais perto de «Tu», no centro, em três anéis, **Hoje**, **Esta semana** e **Mais antigas**: até 15 rostos, os mais recentes, cada um na forma que escolheste, com o nome por baixo, e um anel da cor de destaque com um número quando há algo novo; o resto fica a um toque em «+N mais». Cada rosto guarda o seu lugar e não salta quando chega uma mensagem: só o seu anel muda com o tempo. Um toque num rosto mostra um cartão com a última mensagem, «Abrir a conversa» e, para um contacto do Erevos, «Ligar»; um segundo toque abre a conversa. **Lista / Mapa** debaixo da saudação muda logo, e fica. Com uma pesquisa ou o arquivo aberto, vê-se a lista. Um momento depois de o início aparecer, como mapa ou como lista, as linhas do topo (o resumo, Não lidas e Caminhos, os rostos fixados) sobem sozinhas e saem de vista, para caber mais mapa ou mais conversas; puxa para baixo para as trazer de volta. Um leitor de ecrã lê o mapa como uma lista, anel a anel. O fio põe as mensagens numa linha do tempo: a hora numa coluna à esquerda, uma linha com um ponto por mensagem, cheio para as tuas e vazio para as do outro, por cima «Tu» ou o nome, e por baixo onde está a tua, em palavras. Uma mensagem de voz tem um ▶ redondo; uma mensagem que desaparece mostra uma barra que se esvazia e «Desaparece em 58 segundos». A vista de leitura fácil mantém a sua lista e o seu fio. A aparência de uma conversa tem **Esta conversa**: **Como todo o app**, **Balões** ou **Fio**, só para ela, assim uma conversa pode ler-se como Fio enquanto as outras ficam com balões. No fio, manter premida a hora ou o nome de uma mensagem abre o seu menu, como as suas palavras. |
| **Início com cartões** | Em **Ecrã inicial**, **Pilha de cartões** faz do início cartões um sobre o outro, fechados menos a parte de cima: o nome, quantas mensagens esperam e algumas palavras. Um toque abre um no lugar dele: as conversas não lidas, as últimas mensagens de uma conversa com um campo para responder, a semana da Agenda{~, suas fotos}. Você os escolhe em **Cartões do início**, também em ⋯: o que não foi lido em um cartão ou em um por rede, uma conversa ou um grupo, uma pasta, as mensagens favoritas, a Agenda, o mural ou um canal dele, suas notas, a fixada ou a que você escolher, e seus lembretes{~, cada parte da Coleção, um cartão de membro ou um ingresso e, no Android, as chamadas perdidas e os favoritos}. Segure um cartão para movê-lo, dar uma cor, deixá-lo aberto, ocultar o texto ou tirá-lo. **Todas as conversas** abre a lista toda, e Voltar retorna aos cartões. As conversas ocultas nunca aparecem ali. Uma conversa ou nota com PIN próprio mostra só o nome{~, e onde a Coleção pede senha os cartões dela mostram só o deles, até você ligar **Mostrar o que há na Coleção**. Enquanto um cartão da Coleção mostra o que há nela, o Android deixa a tela inicial fora das capturas de tela e dos apps recentes}. |
| **Papel de parede** | O que fica atrás de cada tela: **Como o estilo** (a cena ou o brilho próprio do estilo), **Liso**, ou um padrão desenhado de leve na cor de destaque: **Pontos**, **Grade**, **Listras**, **Estrelas**, **Luzes** (círculos suaves de luz) ou **Degradê**; ou **Foto**, uma foto sua, reduzida, redesenhada e selada, sob um véu para o texto ser legível (**Trocar foto** escolhe outra). A tela da senha mostra a do próprio estilo no lugar. Com uma foto, **Desfoque da foto** é uma barra de nítida a totalmente desfocada: desfocada, os blocos e molduras destacam-se melhor. |
| **Mensagens** | Como uma conversa desenha as mensagens: balões em formato **Arredondado** ou **Quadrado**, ou **Linha**, sem balão mas com uma linha ao lado do texto, como um registro. Em balões, as mensagens do outro lado são blocos como os seus, numa cor própria que se lê sobre qualquer fundo. **Cor das suas mensagens** e **Cor das mensagens recebidas**: **Automático**, como a aparência as faz, ou uma cor à sua escolha; fica mais clara ou mais escura só o necessário para as palavras se lerem nela. |
| **Tamanho do texto** | Qual o tamanho do texto das mensagens: **Pequeno**, **Normal**, **Grande** ou **Maior**. O resto da tela continua como está. |

O Erevos recém-instalado começa com **Glass** (**Painéis**), **Modernist**, **Sistema**, **Minha cor** em azul-céu, texto **Como a paleta**, letra **A do telefone** e mensagens **Quadrado**. Uma aparência escolhida antes fica como estava.

Neon, Matrix, Paper e Aurora desenham a própria cena atrás de cada tela, o Personalizado mantém o fundo que você
escolheu e o Material You as cores do celular. O **Glass** funciona com todos: uma cena fica atrás do vidro, em painéis, e para Personalizado, um visual pronto e Material You, **Atrás do vidro** em **Acabamento** escolhe **O fundo próprio** ou **O fundo do vidro**. **Estilo e cores** abre com os visuais prontos; todas as outras escolhas da tabela ficam em **Personalizar**. A tela de senha mostra o visual do primeiro espaço, seja qual for o que esteve aberto por último. A
chuva fica parada quando o celular está configurado para reduzir movimento.

A **Prévia** mostra algumas mensagens e botões no visual que você escolheu. Cada combinação é verificada para que o
texto seja sempre bem legível, também sobre o vidro.

- **Cada espaço guarda a sua própria aparência.**
- **A tela da senha** mostra a aparência usada por último. Para isso ela fica guardada fora dos dados selados: não
  diz nada sobre as suas conversas, mas quem abre o celular vê que aparência você usa.
- **Material You** usa as cores que o Android faz a partir do seu papel de parede (Android 12 e posteriores), claras
  ou escuras como diz o **Tema**, com botões redondos e cartões com cantos suavemente arredondados, na fonte do
  próprio celular. Um papel de parede novo também as muda no Erevos, assim que ele aparece de novo. Elas são lidas no
  celular e não vão para lugar nenhum. Em Androids mais antigos e num computador ele não é oferecido.
- **Ícones do launcher** (Android): a cor de cada um dos ícones do Erevos entre os apps do celular, **Erevos**
  (vermelho, abre as conversas do Erevos, ou a conversa que você deixou aberta){~, **Telefone** (verde, abre o teclado),
  **SMS** (azul, abre a lista de SMS)} e **Contatos** (violeta): vermelho, laranja, verde, azul, violeta ou escuro.
  Cada toque abre o que o ícone dele nomeia, também quando o Erevos mostrava outro deles. A cor é do celular, não de
  cada espaço, pois os ícones aparecem antes de o Erevos ser desbloqueado. Depois de uma mudança, alguns launchers
  tiram o ícone da tela inicial: adicione-o de novo pela lista de apps.
- **Forma** (Android, em **Ícones do launcher**): {~o ícone do **Telefone**, o dos **SMS**, o da **Câmera** e }o dos
  **Contatos** têm onze formas cada um: **Hoje** (o L do Erevos com um pequeno balão escuro), **A · Sem preto** (o
  símbolo branco e maior ao lado do L), **B · Símbolo à frente** (um símbolo branco grande e um L pequeno), **C ·
  Balão claro** (um balão branco com o símbolo na cor do ícone) e **D · O app com o L dentro** (a forma do próprio
  app, branca, com o L do Erevos dentro). Outras seis pintam um fundo próprio: **E · Linha fina** (linhas claras finas
  sobre um tom profundo da cor), **F · Vidro** (um disco de vidro sobre grafite, iluminado pela cor), **G · Suave**
  (um tom claro suave, as linhas em um tom profundo), **H · Grafite** (o símbolo em metal prateado sobre grafite, com
  um toque de cor), **I · Sinal** (uma linha branca fina sobre preto, com um ponto de cor) e **J · Transparente** (o
  símbolo em vidro fosco sobre uma esfera de luz da cor; ao escolhê-la, vem na cor em que o ícone foi desenhado:
  {~Telefone verde, SMS azul, Câmera violeta, }Contatos laranja). Cada ícone tem sua própria forma e sua própria cor:
  uma cor nova mantém a forma, uma forma nova mantém a cor. Depois de uma atualização cada ícone fica como estava.
- **Cor do tema** (Android, em **Ícones do launcher**): o ícone do Erevos{~, o do **Telefone**, o dos **SMS**, o da
  **Câmera**} e o dos **Contatos** tomam a cor mais próxima da do tema, como a tela de abertura, e mudam com ela: com
  a paleta, o estilo, **Minha cor** e, com o Material You, o papel de parede do telefone. O Android só mostra cores
  com que o app foi feito, por isso um ícone toma a mais próxima de 37 (doze matizes, cada um profundo, vivo ou suave,
  e o escuro). A chave liga isso para todos os ícones; **Do tema**, a primeira entre as cores de um ícone, só para
  ele, e uma cor própria tira isso de novo. Em **H · Grafite** e **I · Sinal** só muda o toque de cor. Em **Cores**,
  **Os ícones seguem** mostra como ficarão.
- [~] **Câmera** (Android, em **Ícones do launcher**): a câmera do Erevos com um toque. **Pôr a Câmera entre os apps do
  celular** adiciona um ícone próprio (laranja no começo, na cor que quiser), e segurando o ícone do Erevos também
  aparece **Câmera**, que dá para arrastar para a tela inicial. Os dois abrem a câmera da Coleção, e o que ela tira
  vai direto para a Coleção: com o Erevos bloqueado, na hora, e o que ela tirou só aparece depois da senha (**Abrir a
  câmera sem a senha**, nas configurações da Coleção); com isso desligado, atrás da senha do Erevos e da Coleção.
  Nenhum dos dois aparece enquanto a Coleção está desligada em **Módulos** ou a calculadora está no lugar do Erevos.
- **Pontos e números nos ícones** (Android): o Android dá o ponto ou o número de uma notificação ao app, não a um dos
  ícones dele, então na maioria dos launchers, como os dos Pixel e do GrapheneOS, o da Samsung, o da Xiaomi e o
  Kvaesitso, cada notificação do Erevos (uma mensagem, {~um SMS, |}uma chamada, um aniversário) aparece igual nos ícones
  Erevos{~, Telefone, SMS e| e} Contatos; ali o Erevos não pode mudar isso. Para deixar o ponto só em algumas notificações,
  desative-o para as outras nas configurações do Android para as notificações do Erevos, onde cada tipo de notificação
  tem sua própria chave. Os launchers da Huawei e da Honor aceitam um número para cada ícone: ali, com
  **Configurações** → **Notificações** → **Número no ícone** → **Mostrar o número**, o próprio ícone do Erevos mostra
  as mensagens que a notificação dele conta, {~o do SMS os SMS não lidos, o do Telefone as chamadas perdidas e |}o dos
  Contatos um aniversário de hoje, cada número só no seu ícone.
- **Calculadora no lugar do Erevos** (Android, em **Ícones do launcher**): uma calculadora que funciona aparece entre
  os apps do celular em vez do ícone do Erevos. Toque em **Pôr a calculadora no lugar dele**, digite duas vezes um
  código de 4 a 12 dígitos e toque em **Salvar**. Daí em diante, abra a calculadora, digite o código e depois **=**: o
  Erevos abre, pedindo a senha dele como sempre. Qualquer outra conta é só uma conta. **Mudar o código** o muda;
  **Mostrar de novo o ícone do Erevos** traz o ícone de volta, na cor dele, e esquece o código. Só o ícone fica
  escondido: a lista de apps do Android, os avisos, os apps recentes e {~os ícones Telefone, SMS e Contatos continuam|o ícone Contatos continua}
  mostrando o Erevos. O celular guarda só um hash do código: é uma porta, não a fechadura. Depois que o Erevos é
  apagado, pela senha de pânico ou pelo **Limpar armazenamento** do Android, nenhum código o abre mais: a calculadora
  então abre o Erevos, como novo, e o ícone do próprio Erevos volta ao lugar dela.

  **Por quê:** quem der uma olhada no celular vê uma calculadora, não um mensageiro; a senha continua guardando o que
  há dentro.
- **Barra inferior**: como aparece a barra ao fundo dos ecrãs principais, desenhada como vai ficar. **Conjunto de ícones**: **Contorno**, como antes, **Preenchidos**, **Mosaicos Erevos** (um mosaico de cor com um sinal branco, como o Cadeado do ecrã inicial), **Círculos**, **Anéis**, **Vidro** ou **Neon**. **Cores dos ícones**: **Na cor do aspeto**, **Erevos** (as cores dos mosaicos) ou uma paleta que dá a cada separador a sua cor. **Desenho da barra**: **Cápsula com moldura luminosa**, como antes, **Botões flutuantes**, **Fixa em baixo** ou **Cápsula pequena**. **Palavras sob os ícones**: **Sob cada ícone**, **Só sob o escolhido** ou **Sem palavras**. **Aparência inicial** repõe-na como estava. A barra só muda quando o escolhes aqui, a Vista de leitura fácil mantém a sua própria barra, e o widget também tem o conjunto **Mosaicos Erevos** e as cores **Erevos**.
- **Widget** (Android): a aparência do widget, desenhado como vai ficar. **Conjunto de ícones**: a forma dos ícones
  (**Preenchidos**, como antes, **Círculos**, **Blocos**, **Quadrados arredondados**, **Bolhas**, **Anéis**,
  **Vidro**, **Neon**, **Bicolores** ou **Contorno**). **Cores dos ícones**: uma paleta que dá a cada botão a própria
  cor (**Arco-íris**, **Pastel**, **Neon**, **Pôr do sol**, **Mar**, **Floresta**, **Outono**, **Doce**, **Lavanda**,
  **Fogo**, **Gelo** ou **Retrô anos 80**), ou **Na cor do widget**. **Cor**: o fundo do widget, **Como o app** (o
  claro ou escuro dele e a sua cor), ou escuro, claro, vidro, sem fundo, uma de dez cores ou um de quatro degradês.
  **Disposição**: **Barra**, **Grande** (o nome do app e quantos são novos, nunca de quem nem o quê), **Grade**, **Só
  ícones**, **Flutuantes** (sem fundo) ou **Cápsula**; para **Grande** e **Grade**, deixe o widget com duas linhas de
  altura na tela inicial. **Aparência inicial** o deixa como era. Em **Ordem dos botões**, a ordem dos {~cinco|dois}
  botões dele, da esquerda para a direita: toque em ↑ ou ↓ para mover um botão; **Ordem inicial** os põe de volta. É
  do telefone, igual em cada espaço.
- **Vibrar ao tocar** (Android): uma vibração curta ao tocar numa tecla do teclado, em Enviar, Enter ou num interruptor, e quando se abre um menu; nunca ao deslizar. Ligada, a menos que você a desligue aqui. É do telefone, igual em cada espaço.

- **Busca embaixo:** põe a busca ao lado de **Adicionar um contato**, e o campo dela logo acima do teclado, para um celular
  grande segurado com uma mão. Desativado no começo.

## Num computador {#desktop}

O Erevos também roda num computador, Linux, macOS ou Windows, como um app próprio. Ele conversa por um servidor,
criptografado de ponta a ponta como no celular, e guarda os contatos, as mensagens e as configurações dele selados do
mesmo jeito.

Com o teclado, **Tab** passa de botão em botão e de campo em campo, aqui e no navegador, e um contorno na cor da sua aparência mostra onde você está; **Enter** ou a barra de espaço pressiona.

1. Instale-o. No Linux: o pacote para sistemas baseados em Arch (\`erevos-linux-x86_64.pacman\`, com
   \`sudo pacman -U\`) ou o AppImage. Num Mac: abra a imagem de disco e arraste o Erevos para Aplicativos. Ele não tem
   assinatura paga da Apple, então na primeira vez permita-o em
   **Ajustes do Sistema → Privacidade e Segurança → Abrir Mesmo Assim**. No Windows 10 ou 11: rode
   \`erevos-windows-x64-setup.exe\`, que instala o Erevos só para você, sem administrador, e o põe no menu Iniciar; ou, para levá-lo num pendrive, descompacte \`erevos-portable-x64.zip\` e rode \`Erevos.exe\` na pasta Erevos dele, sem nada instalado (veja o app portátil mais abaixo). Nenhum dos dois tem assinatura
   paga, então na primeira vez o Windows diz que protegeu o seu computador: toque em **Mais informações**, depois em
   **Executar assim mesmo**.
2. Defina o servidor e adicione contatos como no celular, veja [Conversar por um servidor](#relay). **Copiar meu link de
   contato** copia o seu link, para colar onde ele deve ir.

- **O que só o celular faz:** Bluetooth, Wi-Fi Aware e LoRa, e os testes deles. Os contatos na mesma rede Wi-Fi ele
  alcança como um celular, veja [Conversar com um celular por perto](#nearby). O resto é igual: espaços e a segunda
  senha, conversas ocultas, mensagens de voz, conversas importadas e backups.
- **Onde ele guarda as coisas:** numa pasta própria (no Linux \`~/.config/Erevos\`, num Mac
  \`~/Library/Application Support/Erevos\`, no Windows \`%APPDATA%\\Erevos\`), selado como no celular. O keystore dele
  é selado com o chaveiro do sistema (num Mac o Keychain, no Windows a chave da sua conta do Windows). Num sistema
  Linux sem chaveiro (KWallet ou GNOME Keyring), ou com um que o Erevos não encontra, o Erevos abre com uma nota e não
  guarda nada: inicie o chaveiro, ou passe ao Erevos \`--password-store=gnome-libsecret\`. Iniciado com
  \`--plain-secrets\`, ele guarda o keystore ali como está, legível pelo seu usuário: então defina um bloqueio com
  senha. Assim que o Erevos encontra um chaveiro, o próximo início sela com ele o que foi guardado assim.
- **O app portátil, para Windows e Linux** guarda tudo na pasta \`data\` ao lado dele, e nada no computador: leve a pasta Erevos inteira num pendrive. Nela, \`Erevos.exe\` é para Windows e \`Erevos.AppImage\` para Linux, sobre a mesma pasta \`data\`: em qualquer dos dois sistemas é o mesmo Erevos, com as mesmas conversas e o mesmo dispositivo vinculado. Ele não criptografa o cofre de chaves com a chave da sua conta no computador, que só abre em um computador, mas com uma frase de acesso que você escolhe na primeira vez e digita sempre que ele abre. Ninguém pode redefini-la, nem os criadores do Erevos: sem ela, só um backup traz suas conversas de volta. Para trazer suas conversas de um Erevos instalado, faça um backup lá e restaure-o no portátil. Deixe o arquivo \`PORTABLE.txt\` na pasta: sem ele (e, no Windows, sem a pasta \`data\`), ele funciona como o app instalado. Um Erevos mais antigo não abre uma pasta \`data\` que um mais novo abriu, para não estragá-la: ele avisa e não muda nada. Para Linux o pendrive precisa estar formatado em exFAT ou NTFS, que o Windows também lê: em FAT32, como vem a maioria dos pendrives, o Linux não roda nenhum programa a partir do pendrive. Formatar apaga o pendrive, então copie antes a pasta Erevos para outro lugar e coloque-a de volta depois. O Linux também precisa do FUSE 2 para um AppImage (o pacote \`libfuse2\`, em alguns sistemas \`fuse2\` ou \`libfuse2t64\`); sem ele, abra-o num terminal com \`./Erevos.AppImage --appimage-extract-and-run\`, que descompacta o programa, não os seus dados, na pasta temporária do computador enquanto ele roda. O próprio sistema ainda pode anotar que um programa rodou, como com qualquer programa, e o Windows guarda a regra do firewall se você permitiu uma; nada das suas conversas nem das suas chaves.

**Por quê:** sem chaveiro, o keystore ficaria no disco como está, legível pelo seu usuário, então o Erevos não guarda
nada ali a menos que você escolha isso com \`--plain-secrets\`: nenhum slot de senha fica ali sem selo por surpresa.

- **O firewall do Windows** pergunta, na primeira vez que o Erevos abre, se ele pode usar a rede. Permita nas redes
  privadas, ou celulares e computadores na mesma rede Wi-Fi não conseguem alcançá-lo; os servidores funcionam de qualquer
  jeito.
- **As mensagens de voz** gravadas num computador são Opus, num celular AAC. As duas tocam nos dois.
- **As fotos** vêm dos arquivos do computador; não há câmera. **Salvar** pergunta onde pôr uma foto ou um arquivo.
- **Um computador e um celular podem compartilhar uma conta:** conecte o computador ao celular, e os dois têm as
  mesmas conversas e contatos, veja [Dispositivos conectados](#devices). Ou um backup move tudo de um para o outro,
  veja [Backups](#backup), e a partir daí use só um deles.
- **Em segundo plano:** fechar a janela dele deixa o Erevos rodando na bandeja do sistema (num Mac, no Dock), a menos
  que você desligue: **Configurações** → **Notificações** → **Em segundo plano** → **Sair ao fechar**. Ele continua
  esperando no servidor: uma chamada toca, com um toque próprio, e traz a janela de volta, e uma notificação diz quantas
  mensagens não foram lidas, nunca de quem nem o quê, até o Erevos aparecer de novo. Você o abre pelo ícone dele na
  bandeja, ou iniciando o Erevos de novo, e sai pelo menu desse ícone (num Mac, pelo menu dele). Onde a área de trabalho
  não mostra bandeja, como o GNOME sem uma extensão para isso, iniciar o Erevos de novo traz a janela de volta. Depois
  de sair, ele não recebe nada: as mensagens esperam no servidor, e uma chamada aparece como chamada perdida quando ele
  abrir.
- **As chamadas** tocam enquanto o Erevos está à vista, com um toque próprio: dois toques curtos a cada 3 segundos,
  até a chamada ser atendida ou terminar.
- **Testado até agora** no Linux. As versões para Mac e Windows são compiladas e abertas nos computadores do GitHub,
  ainda não por uma pessoa.
- **Pelo teclado:** Ctrl+K busca nas conversas, Alt+↓ e Alt+↑ vão para a próxima e a anterior, ↑ em um campo
  vazio muda sua última mensagem, Shift+Enter faz uma nova linha e Ctrl+/ mostra a lista. No Mac, ⌘ faz o que o Ctrl faz.

## Dispositivos conectados {#devices}

A mesma conta no celular e num computador, ou num navegador: as mesmas conversas, contatos e mensagens nos dois. O
celular continua sendo a conta: só ele adiciona contatos, e conecta e desconecta dispositivos. Cada dispositivo
conectado tem chaves próprias, que o celular assina numa lista dos dispositivos da conta e entrega aos contatos dele.
Os contatos nesta versão então escrevem também para cada dispositivo, criptografado de ponta a ponta, e assim ele
recebe as mensagens deles com o celular desligado; para os que estão em versões mais antigas, o celular repassa ao
computador o que chega, e sela para eles o que o computador escreve. Os contatos veem a mesma conta e o mesmo número
de segurança, seja qual for a versão do {=Erevos} que tenham.

**Por quê:** cada dispositivo tem chaves próprias, nunca uma cópia das da conta: o Erevos não tem servidor que pudesse
cortar um dispositivo perdido, então um dispositivo nunca é mais do que uma entrada numa lista que o celular assina, e
desconectá-lo basta. A lista sempre tem quatro lugares, e os que nenhum dispositivo ocupa guardam chaves feitas para
nada, então os contatos não conseguem saber quantos dispositivos você tem. E com o celular como a conta, os contatos
em qualquer {=Erevos} mais antigo alcançam você como antes.

Para conectar um computador:

1. No computador, num espaço sem conversas próprias (uma instalação nova, um espaço que uma senha nova abre, ou as
   conversas de um computador conectado restauradas do backup dele), abra **Configurações** → **Dados e
   dispositivos** → **Dispositivos conectados**. Ali, **Conectar ao meu celular** vem primeiro e mostra na hora um
   pequeno código QR: não há nada para digitar.
2. No celular, escaneie o código com a câmera: o Erevos pergunta **Conectar … a este celular?** Escolha o que do
   histórico vai (**Todas**, **Do último mês**, **Da última semana** ou **Nenhuma**) e se vão **Fotos e arquivos
   também**, depois toque em **Conectar**. É só isso: o celular dá ao computador o que ele precisa pelo Nostr,
   criptografado de ponta a ponta, o computador mostra ao celular o próprio código e os códigos de segurança são
   comparados sozinhos, então você não digita nem compara nada.
   Para mais segurança, ative **Conferir com um código de segurança** antes de **Conectar**: as duas telas mostram então
   um código de quatro grupos de cinco dígitos, e o computador só é vinculado quando você toca em **São iguais** nele;
   **São diferentes** cria um código novo. Um computador com um Erevos anterior fica esperando: vincule-o do outro
   jeito, abaixo.
3. Se o Nostr não puder ser alcançado, ou o computador não puder usar o servidor, ele avisa. Ali toque em **Conectar de
   outro jeito**: se ele pedir um servidor, o do LPHL já vem preenchido, então toque em **Entrar com LPHL** para um token
   próprio do computador, ou digite outro servidor e o token dele. Dê um nome ao dispositivo e toque em **Conectar ao meu
   celular**: ele mostra então um código QR maior. Escaneie-o com o celular, ou copie o código, cole-o no celular em
   **Código do computador** e toque em **Avançar**. O celular mostra o nome do computador e um código de quatro grupos
   de cinco dígitos; escolha como acima e toque em **Conectar**.
4. Só assim o computador mostra também um código: se for o do celular, toque em **São iguais**. Se não, toque em **São
   diferentes**: outra pessoa pode ter lido o código QR dele, e nada foi para ela. As conversas ocultas se conectam só
   assim, por dentro delas, com o código completo.

Um tablet Android, ou outro celular com Android ou Sailfish OS, também se conecta encostando, com NFC nos dois. No tablet, toque em **Conectar um dispositivo novo**, depois **Conectar de outro jeito** e **Conectar ao meu celular**; no celular, toque em **Conectar um dispositivo novo** e depois em **Encostar os celulares** sob **Tablet ou outro celular: encoste-os**, e encoste um nas costas do outro. O celular pega o código do tablet como se o tivesse escaneado, e o resto segue como em 3 e 4: vocês comparam nos dois o código de quatro grupos de cinco dígitos. Um computador ou um navegador continua com o código QR.

Então as conversas chegam ao computador, e depois delas as mensagens escolhidas.

**Meus dispositivos:** **Dispositivos conectados** abre em **Meus dispositivos**: primeiro este celular, depois cada dispositivo conectado num cartão próprio, aberto agora ou fechado desde quando, com uma palavra sobre o que está igual lá. Toque num cartão para a página dele: uma linha para cada coisa que vai para ele (conversas e grupos, contatos, fotos e arquivos, configurações{~, SMS, a Coleção}{+, contas de redes}), os interruptores do que vai, e **Segurança e avançado** para trazer as mensagens de novo{+, enviar as contas} e desconectá-lo. Uma linha diz **Iguais · 14:05** só depois que o próprio dispositivo disse que tem tudo o que o celular lhe enviou, sem nada enviado desde então; até lá diz **Enviado, ainda sem confirmação**, e um dispositivo fechado diz isso assim que é aberto. Um Erevos mais antigo que este nunca diz, então mostra só o que foi. Num dispositivo conectado, **Meus dispositivos** mostra o mesmo sobre ele, e o celular que tem a conta.

Enquanto **Dispositivos conectados** ou as configurações de privacidade e segurança são lidos, uma pequena roda mostra isso; se não der para ler, ele
diz, com **Tentar de novo**, e nunca as palavras do próprio erro, que poderiam citar um arquivo ou uma configuração.

- **Mensagens** dos contatos chegam aos dois, e cada um as guarda uma vez: uma que chega de novo dentro de 30 dias
  (até 2000 de um contato) não é guardada de novo, mesmo depois de ter desaparecido ou sido apagada ali. Para isso
  cada um guarda, por 30 dias, quais mensagens chegaram e em que dia, não o que diziam, também depois de terem
  desaparecido ou sido apagadas, e num backup feito nesse meio-tempo; o celular também guarda isso para um contato que
  conectou um dispositivo. O que você escreve no computador vai para um contato nesta versão direto dele, depois que o
  contato escreveu para o computador, e pelo celular nos outros casos: o celular a mostra como sua, e o contato a
  recebe da conta. O que você escreve no celular aparece também no computador. Marcas de leitura, reações, fixações,
  votos, apagar dos dois celulares, nomes, temporizadores, visual e fotos das conversas, aparecer offline e aceitar
  solicitações vão nos dois sentidos. Uma estrela, ou apagar em **Este celular**, feito no celular vai também para o
  computador; feito no computador, fica lá.
- **Com o celular desligado**, os contatos nesta versão ainda alcançam o computador, e o computador a eles: o que eles
  escrevem, leem e aquilo a que reagem chega, e o que você escreve vai. Se o celular fica desligado tanto tempo que a
  fila dele no servidor enche (1000 mensagens), o que eles escrevem e leem ainda chega ao computador, uma mensagem de voz
  longa inteira; aquilo a que reagem, o que fixam, votam ou apagam, e as chamadas deles, não passam até o celular estar
  ligado de novo. Para contatos em versões mais antigas (adicioná-los também) e grupos, **o celular precisa estar ligado** e alcançar o servidor: o que o computador escreve nesse meio-tempo
  espera no servidor, e vai assim que o celular volta. Alguém novo cujo link de contato é desta versão o computador adiciona também com o
  celular desligado: ele mesmo começa a conversa, a pessoa vê sua conta como uma solicitação, e o celular a adiciona
  também assim que liga. Dois ou mais dispositivos conectados também se alcançam direto:
  com o celular desligado, cada um ainda mostra o que os outros escrevem, leem e aquilo a que reagem, e as mudanças que
  fazem nos contatos; um que perdeu a primeira mensagem de outro recebe uma nova um dia ou mais depois. Um computador
  que ficou desligado por mais tempo do que o servidor guarda mensagens (14 dias), ou que perdeu a primeira mensagem de
  um contato para ele, ainda recebe o que o contato escreve depois: o {=Erevos} do contato recomeça com ele um dia ou mais
  depois, e então cada vez com menos frequência, até ele responder. Depois que um contato apaga você e o adiciona de
  novo, o computador também recomeça com os dispositivos dele.
- **Fotos e arquivos** que chegam ficam no servidor até o celular e o computador os pegarem; então o celular os apaga de
  lá. Um que o computador nunca pega some quando ele é desconectado, ou depois de 14 dias, como qualquer um não pego.
- **Conversa comigo** é igual em cada dispositivo: uma nota, foto, arquivo ou mensagem de voz escrita em um vai para
  os outros, e também um lembrete definido, mudado ou visto e uma nota apagada; de duas mudanças na mesma nota, fica a
  mais recente. O que foi escrito antes de conectar vai uma vez, nos dois sentidos, assim que os dois têm esta versão.
  Um lembrete aparece em cada dispositivo no horário dele, e visto em um sai dos outros. A foto ou o arquivo de uma
  nota vai como cópia no servidor, apagada de lá assim que é pega, ou, para dois dispositivos ou mais, deixada lá até
  expirar (14 dias). As notas das conversas ocultas vão só dentro da própria conexão delas, mais abaixo.
- **Configurações:** o idioma, a aparência (o estilo, as cores, o tamanho do texto) e **Visto por último** são os
  mesmos em todos os dispositivos do espaço: mudados em um, mudam também nos outros. Uma foto atrás das telas fica no
  dispositivo onde foi escolhida, assim como tudo o que diz respeito a um só dispositivo: senhas, PINs e o código de
  pânico, o tempo do bloqueio, a vibração, o servidor e o Tor,{~ os módulos,} o nome do dispositivo. Um dispositivo que deve
  manter as suas: **Configurações** → **Dados e dispositivos** → **Dispositivos conectados** → **As mesmas
  configurações em todos os dispositivos** desligado. Ligado de novo, pega na hora as dos outros. As conversas ocultas
  mantêm as suas.
- **Pelo Tor para uma conversa:** o interruptor **Pelo Tor** nos **Detalhes** de uma conversa do Erevos é igual em cada
  dispositivo: ativado ou desativado em um, fica assim em todos. Num dispositivo sem Tor, como o app web, essa
  conversa não envia nada enquanto estiver ativado. Um dispositivo com uma versão mais antiga nunca o desativa nos
  outros. Veja [Pelo Tor](#tor).
- **No mesmo Wi-Fi:** o celular e um computador no mesmo Wi-Fi ou hotspot (com **Encontrar Erevos na mesma rede Wi-Fi** ligado)
  passam um ao outro o que muda direto ali, também sem internet; o servidor recebe mesmo assim a cópia dele, que então
  não muda mais nada. Só os do espaço: as conexões das conversas ocultas vão pelo servidor.
- **Chamadas** tocam no celular e no computador. Atenda em qualquer um: o outro para de tocar, e diz que ela foi
  atendida em outro dispositivo. Recusar uma chamada num deles a recusa nos dois. Com um contato nesta versão, o
  computador liga e recebe chamadas sozinho, com o celular desligado também; com um contato numa versão mais antiga
  ele liga pelo celular, que só precisa ficar ligado para estabelecer a chamada. Nos dois casos a chamada em si vai
  direto entre o computador e o contato, criptografada entre eles.
- **Enviar mais tarde** funciona no computador também. Para um contato nesta versão o computador mesmo entrega a
  mensagem ao servidor, com uma cópia para cada dispositivo dele, então ela sai na hora certa com o seu celular desligado
  e chega aos dispositivos dele com o celular dele desligado; para um contato numa versão mais antiga ela vai pelo
  celular. Cada dispositivo seu a mostra como agendada, e apagá-la em qualquer um antes da hora a cancela em todos.
- **Grupos** também estão no computador, com as mensagens, fotos, arquivos e mensagens de voz deles. Escreva neles,
  responda, reaja, vote, fixe, apague as suas para todos, adicione e tire membros, renomeie um ou saia dele, ali como
  no celular: o celular faz isso pelo computador, como se fosse seu. Uma foto ou arquivo que o celular guarda vai para
  o computador como uma cópia no servidor, apagada de lá assim que o computador a pegou. O que os membros fazem depois
  com uma mensagem (reagir, votar, fixar, apagá-la para todos) aparece também no computador, assim como uma estrela ou
  apagar em **Este celular** feito no celular. Uma mensagem que o celular não conseguiu enviar ao grupo (um grupo
  fechado nesse meio-tempo, por exemplo) aparece no computador como **Não enviada pelo celular**. Criar um grupo, os
  grupos públicos e as chamadas em grupo ficam no celular por enquanto.
- **Os grupos ficam em** um dispositivo à sua escolha: no celular, em **Configurações** → **Dados e dispositivos** →
  **Dispositivos conectados** → **Os grupos ficam em**, escolha **Este celular** ou um computador conectado. As chaves dos
  grupos vão então para lá, nunca copiadas, então os grupos funcionam lá com o celular desligado, e dá para criar novos
  lá; o celular e os outros dispositivos escrevem neles por meio dele, então ele precisa estar ligado. Os membros não
  veem nada novo: você, como sempre, só que suas mensagens de grupo chegam a outra fila. Para movê-los, os dois precisam
  estar ligados e o servidor, e os grupos públicos ficam no celular (saia deles primeiro). Para desconectar esse
  computador, traga primeiro os grupos de volta para o celular. Se ele foi perdido, desconecte-o mesmo assim: os grupos
  aparecem então como abandonados no celular. Um computador com um {=Erevos} mais antigo não pode guardá-los.
- **Conversas ocultas e segundas senhas** nunca vão com a conexão do espaço: cada uma se conecta por conta própria, de
  dentro. Para uma posição de conversas ocultas: no computador, abra essa posição com o PIN dela, nova e vazia como um
  PIN novo a deixa; ela recebe sozinha uma fila própria no servidor, no mesmo servidor das suas conversas; depois toque em
  **Dispositivos conectados** abaixo da lista dela, e em **Conectar ao meu celular**. No celular, abra a mesma posição
  com o PIN dela, toque em **Dispositivos conectados** abaixo da lista dela e escaneie o código do computador com a
  câmera enquanto a posição continua aberta, ou cole lá; depois como acima. Um código mostrado numa posição conecta só
  uma posição, e o de um espaço só um espaço: lido pelo outro, ele simplesmente some, e **Conectar ao meu celular** começa de novo no computador. A
  posição passa a ter uma conexão própria, com chaves próprias e sua própria lista de dispositivos, assinada pela
  própria conta dela, então os contatos dela nesta versão escrevem diretamente para a posição do computador. As
  mensagens, contatos, grupos, chamadas, fotos e arquivos e a Conversa comigo dela vão entre as duas posições como os do
  espaço entre dispositivos conectados{+, e também as próprias contas Matrix, XMPP e Nostr dela, sempre, e de novo quando mudam}. Nada disso aparece no espaço, nas telas dele ou nos dispositivos conectados
  dele, e a conexão do espaço nunca leva nada de uma posição: o que uma posição guarda da conexão dela é criptografado
  com a própria chave dela, entre valores feitos para nada para as outras posições, num arquivo do mesmo tamanho haja
  posição conectada ou nenhuma. A conexão funciona enquanto a posição está aberta, e também fechada se **Receber quando
  fechadas** estiver ativado; fechada sem isso, nada dela se sincroniza, e o que chega espera no servidor (14 dias) até ela
  abrir, dos dois lados. No computador, novos grupos e chamadas em grupo ficam no celular, uma conversa não pode ser
  movida para a posição nem para fora dela (mova pelo celular), e uma chamada atendida lá para o toque do celular só
  enquanto a posição está aberta no celular. As conversas ocultas escrevem para os dispositivos de um contato nesta
  versão como as suas outras conversas, então esses as recebem com o celular do contato desligado, e para o contato elas
  parecem as conversas de um celular que nunca conectou um dispositivo. Uma conversa movida para as conversas ocultas no
  celular sai do computador. Movida para as conversas ocultas, ou delas para as suas conversas, uma conversa escreve só
  para o celular do contato, como faz um {=Erevos} mais antigo, até voltar para onde foi criada: o {=Erevos} do contato é
  avisado primeiro, então os dispositivos dele param de escrever para os seus, e ele pode perceber por isso que a
  conversa deixou de saber de dispositivos conectados: se ela lhe deu a lista dos seus dispositivos, que ela foi para as
  conversas ocultas. Um espaço que uma segunda senha abre só conecta de dentro dele, a dispositivos próprios.
- **Trazer as mensagens de novo**, no celular, envia de novo um período do histórico, com as reações, fixações, votos
  e estrelas dele; o que o computador já tem não é guardado duas vezes. Quando uma parte do
  histórico se perde no caminho, o computador diz **Algumas mensagens mais antigas não chegaram**, e como trazê-las.
- [+] **Matrix, XMPP e Nostr**: todos os dispositivos conectados as recebem, e elas seguem as mudanças no celular: uma conta da qual se sai lá, ou trocada por outra, sai também dos dispositivos. O computador entra nas
  contas Matrix e XMPP deste espaço e leva a chave das conversas Nostr dele, cada uma como um novo dispositivo
  próprio: o celular fica com o seu. Para um computador já conectado, toque em **Enviar as contas** embaixo dele no
  celular. XMPP e Nostr chegam sozinhos. Um servidor Matrix raramente deixa o celular fazer entrar um novo
  dispositivo: então **Dispositivos conectados** no computador avisa, e **Entrar no Matrix** ali abre o Matrix com o
  ID já preenchido, para a senha dela, uma vez só. As chaves da conta vêm do celular, então não é preciso chave de
  segurança nem verificar por emoji, e as mensagens de antes abrem pelo backup de chaves dela. Um computador que já
  tem uma conta própria em uma delas a mantém, e o que ainda não pôde chegar (por estar offline, por exemplo) é
  tentado de novo toda vez que ele abre. Depois de desconectado, o computador sai das contas que trouxe. Uma posição
  de conversas ocultas conectada por conta própria dá as próprias contas do mesmo jeito, pelos próprios **Dispositivos
  conectados**, para a mesma posição no computador: nunca as do espaço, e as do espaço nunca vão para ela. Cada
  dispositivo entra como ele mesmo, nunca com uma cópia das chaves do celular, que seria usada duas vezes e quebraria
  a criptografia; assim cada um pode ser desconectado sozinho, a partir dos dispositivos da conta.
- [~] **Num computador por um tempo** (Android): algumas conversas deste celular no navegador de um computador que não
  é seu, ou onde nada deve ficar. Nada é conectado. Em **Dispositivos conectados** toque em **Num computador por um
  tempo**, abra no navegador do computador o endereço mostrado ali, e toque em **Escanear o código** para ler o código
  dessa página. Depois marque as conversas que vão aparecer, ative **Só leitura** se ninguém deve escrever de lá, e
  toque em **Mostrar 1 conversa**. A página mostra essas conversas como estão no celular, e o que você escreve lá o
  celular envia. O celular precisa ficar ligado; pode estar bloqueado. No mesmo Wi-Fi os dois se falam diretamente;
  senão, eles se encontram no servidor de chamadas ao lado do seu servidor, com criptografia entre os dois, e o
  celular pede antes o número de dois dígitos que a página mostra, então continue só se esse computador estiver na sua
  frente. A página tem então o acesso do celular a esse servidor de chamadas, que termina sozinho em até 12 horas. As
  conversas ocultas, as conversas com PIN próprio ou com as capturas de tela bloqueadas, os pedidos de mensagem e o
  que se vê ou se ouve uma única vez nunca aparecem lá, e as mensagens de voz e os arquivos abrem só no celular. Fecha
  após 10 minutos sem nada feito lá, em uma hora no máximo, assim que você muda de espaço ou usa o código de pânico,
  pela página, com **Fechar agora** no celular, ou pela notificação dele. O Erevos não deixa mensagens nem chaves no
  computador, mas um computador infectado pode guardar o que mostrou: escolha só o que precisa.
- [~] **SMS**: os SMS do celular podem aparecer também nos dispositivos, e ser respondidos de lá pelo celular, depois de
  ativar em **Configurações** → **Telefone e SMS** → **SMS** → **Também nos meus dispositivos conectados**, veja
  [SMS](#sms).
- **Desvincular**, no celular, desconecta um dispositivo na hora: nada mais vai para ele, e nada que ele envia é
  aceito. Os contatos nesta versão ficam sabendo na próxima vez que o celular alcança o servidor: param de escrever para
  ele, e não aceitam mais nada dele. É assim que se desconecta um computador perdido. Se ele estiver ligado, ele é
  avisado, e as conversas da conta saem dele. No computador, **Desconectar este dispositivo** faz o mesmo de lá.
- **Até quatro** dispositivos se conectam a um celular. Um backup não leva as conexões, mas depois de restaurar um em
  outro celular, esse celular pede a cada dispositivo que ainda é seu que se conecte de novo, com um toque em cada um,
  veja [Backups](#backup). Onde o Erevos tem bloqueio por senha, vincular pede primeiro a senha do espaço, também no modo rápido; diz o que a vinculação entrega, e não traz nenhuma mensagem a menos que você escolha mais.
- **Uma palavra para cada dispositivo:** em **Dispositivos vinculados** no celular, cada dispositivo mostra **Tem a
  conta** (este celular), **Confiável** (vinculado), **Aguardando** (São iguais ainda não tocado nele) ou
  **Desvinculado**, com o dia. **Perdi um dispositivo** diz, antes de você tocar em **Desvincular agora**, o que acontece
  na hora e o que não: o que um computador perdido tinha fica nele, atrás do próprio PIN, até ele ficar online, e o
  Erevos não pode tomar de volta chaves que um dispositivo já tem. Num computador, **Perdi meu celular** diz o que ainda
  funciona sem o celular e o que fazer: restaure o backup num celular novo, e peça para vincular de novo só os
  dispositivos que estão nas suas mãos.
- **O que vai para eles:** abaixo dos aparelhos, o celular mostra o que os vinculados recebem: conversas, grupos,
  contatos, arquivos e marcas de leitura{~, e a **Coleção** e os **SMS** quando você toca neles}. As conversas ocultas se
  vinculam à parte, e o PIN, a digital, as permissões e o LoRa ficam em cada aparelho. Enquanto as mensagens chegam, **Dispositivos conectados** no computador diz **Trazendo suas mensagens…** com quantas chegaram até agora, e você pode usá-lo enquanto isso; ali **Igual nos dois** diz o que vai nos dois sentidos, e se o celular não dá sinal por 45 minutos, um cartão diz o que ainda funciona sem ele.

## Num iPhone, pelo navegador {#iphone}

O Erevos não tem app na App Store. Num iPhone ele roda como um app web, adicionado à tela de início pelo Safari, sem
conta Apple. Ele conversa por um servidor, criptografado de ponta a ponta como no celular, e guarda os contatos, as
mensagens e as configurações dele selados do mesmo jeito, no armazenamento do Safari para o app.

1. Abra no **Safari** o endereço do servidor do Erevos que você recebeu. O Erevos mostra como adicioná-lo: toque em
   **Compartilhar** (no iOS 26, dentro de **•••**), depois em **Adicionar à Tela de Início**, e então abra o Erevos
   pela tela de início. Precisa do iOS 17 ou posterior.
2. No Erevos, abra **Configurações** → **Privacidade e segurança** → **Este app web** e compare a impressão digital da
   chave de publicação com a que você recebeu junto com o endereço, caractere por caractere. Se for diferente, apague
   o app e avise quem lhe deu o endereço.
3. Defina um bloqueio com senha (no Erevos, **Configurações** → **Privacidade e segurança** → **Bloqueio e segunda
   senha**). Na web é onde ele mais importa: veja abaixo.
4. Defina o servidor e adicione contatos como no celular, veja [Conversar por um servidor](#relay).

> **Nunca apague o Erevos da tela de início, nem os dados dele no navegador, para atualizá-lo: os contatos, as
> mensagens e as configurações dele vão junto, e só um backup os traz de volta.** Ele se atualiza sozinho, veja
> [Atualizações](#updates).

**Como ele verifica a si mesmo.** Um app web é código que o servidor envia, então um servidor invadido, ou obrigado a
isso, poderia enviar código alterado. O Erevos não aceita esse código de confiança:

- Na primeira vez que abre, ele busca o código dele com uma lista de cada arquivo e da impressão digital dele,
  assinada com a chave de publicação, que só a pessoa que faz as versões tem; o servidor não a tem. Ele verifica a
  assinatura e cada arquivo, guarda-os no iPhone, e a partir daí só executa esses. O servidor não pode mudá-los.
- Uma atualização só é aceita se for assinada com a mesma chave e for mais nova que a que está em uso; ela começa na
  próxima vez que o Erevos abre. Uma sem assinatura ou mais antiga é recusada, e o Erevos avisa.
- Quem quiser pode verificar o servidor: \`node pwa/release.mjs verify https://<endereço>\` verifica a assinatura e
  cada arquivo que o servidor entrega, e \`scripts/reproduce-web.sh <versão> https://<endereço>\` compila essa versão de
  novo a partir do código-fonte e verifica se cada arquivo sai igual.

**O que resta.** Estes são limites reais; conheça-os:

- **Na primeira vez** que você o abre, você confia no servidor: é ele que envia a parte que verifica. O passo 2 é
  como você pega um servidor errado.
- **A própria parte que verifica** (o service worker) é buscada de novo pelo Safari pelo menos uma vez por dia, e o
  Safari pode substituí-la sem perguntar ao Erevos. O Erevos então verifica a nova com a versão assinada e avisa você
  (**O Erevos foi adulterado**), mas um servidor que soubesse como poderia passar por essa verificação. Se você vir o
  aviso, não abra mais o Erevos por esse servidor até isso ser explicado. Com um bloqueio com senha, as suas conversas
  continuam seladas.
- **Sem Bluetooth nem conexão por perto**{~, e sem SMS}: o Safari não os permite.
- **Só enquanto está aberto:** o iOS para os apps web em segundo plano, então as mensagens chegam quando você abre o
  Erevos; até lá elas esperam no servidor.
- **As chamadas** tocam enquanto o Erevos está aberto, com um toque próprio: dois toques curtos a cada 3 segundos. O
  Safari só deixa tocar depois que você tocou no Erevos desde que ele abriu, e não com o iPhone no silencioso. Com o
  Erevos fechado, uma chamada não toca: só aparece a notificação “Chamada”, se as notificações estiverem ativadas. A
  Apple não permite nada além disso a um app web; para tocar como um telefone seria preciso um app da App Store.
- **As notificações** com o Erevos fechado ficam desativadas a menos que você as ative: no Erevos, **Configurações** →
  **Notificações** → **Notificações com o app fechado** → **Ativar** (iOS 16.4 ou posterior, pela tela de início).
  Quando chegam mensagens, ou toca uma chamada, o seu servidor envia um push pela Apple, e o Erevos mostra quantas
  mensagens chegaram desde a última vez que você o abriu (**3 novas mensagens**), ou **Chamada** quando só tocou uma
  chamada, no idioma do app, nada mais. A contagem é criptografada para o seu iPhone: a Apple vê quando chega algo para
  o seu iPhone, e que ele usa o {=Erevos}, nunca o quê nem de quem. Com um servidor, ou o {=Erevos} de um remetente, mais antigo
  que a versão 2.0.0, ou com uma mensagem que outros celulares levaram até o servidor, não há número: o Erevos mostra
  **Nova mensagem**, ou **Novas mensagens** se chegaram mais, até você abri-lo. Elas são por espaço, nunca para as
  conversas ocultas, e o seu servidor precisa estar configurado para enviá-las. Elas chegam também para a fila própria de
  cada contato: o seu servidor então tem um endereço de push para todas as filas dos seus contatos, e a Apple recebe um
  push para cada contato que escreveu, com 15 segundos de intervalo, então por uma sequência assim ela pode adivinhar
  quantos escreveram ao mesmo tempo, nunca quem. Com elas, o ícone do Erevos na tela de início também mostra um número:
  as mensagens não lidas do espaço que você tinha aberto, que ficam depois que o Erevos é fechado, e as que chegaram
  depois (o que chegou sem número conta como uma), nunca as de uma conversa oculta. **Configurações** → **Notificações**
  → **Número no ícone** o desliga. As notificações funcionam pelo serviço de push da Apple, pelo do Google (Chrome, e
  Edge no Android, Brave e Opera), pelo da Mozilla (Firefox) e pelo da Microsoft (Edge no Windows): um navegador que use
  outro não pode ativá-las, a não ser que quem cuida do seu servidor permita o serviço de push desse navegador. Cada espaço
  que as ativa tem o seu próprio endereço de push, então nenhum servidor recebe nunca o de outro espaço, e o endereço não
  liga os seus espaços entre si. Para isso cada um desses espaços tem o seu próprio service worker no navegador: quem
  puder ver as configurações do navegador pode contá-los, e assim quantos espaços têm as notificações ativadas. Uma
  solicitação de mensagem de alguém novo, pelo seu link de contato, pode aparecer só quando o Erevos abrir. O número no
  ícone aparece também num Mac com “Adicionar ao Dock” do Safari, e no app web instalado pelo Chrome ou pelo Edge no
  Windows, macOS ou ChromeOS. Nenhum banner **Nova mensagem** aparece sobre o Erevos enquanto ele está aberto na tela. A
  tela **Notificações com o app fechado** diz quando o navegador ou o celular não as permite e, depois de você
  desativá-las, quando o seu servidor ainda não pôde ser avisado e pode ainda enviar uma: o Erevos avisa o servidor assim que
  conseguir alcançá-lo. Quando o navegador muda o endereço de push dele, ou o serviço de push o descarta, o Erevos
  entrega ao seu servidor o novo por conta própria quando volta à tela.
- **Verificar notificações**, ao lado de **Desativar** quando estão ativadas, dá de novo ao seu servidor o endereço
  push para o espaço, seus contatos e seus grupos, e diz se este dispositivo permite notificações e tem endereço push,
  e para quantos deles seu servidor o recebeu, com a hora da verificação; nunca o endereço em si. Quando uma
  notificação não veio, mostra se falta algo no iPhone ou no servidor, e corrige o que puder.
- **Permissões:** no Erevos, **Configurações** → **Geral** → **Permissões** mostra o que o navegador deixa o Erevos
  fazer: se ele roda pela tela de início, as notificações com o app fechado (necessárias assim que este espaço as
  ativou), o microfone para as chamadas, a câmera para as videochamadas, e se o navegador guarda os dados do Erevos de
  vez. Sem isso, o Safari pode apagar os dados quando o iPhone fica sem espaço, então um backup é a rede de segurança.
  Cada item tem o porquê, e um botão com a pergunta do próprio navegador; onde o navegador não pergunta mais, ele diz
  onde está a configuração (**Ajustes → Notificações → Erevos**, ou **Ajustes → Apps → Safari → Microfone**). Ele só
  lê o que o navegador diz. Um navegador não deixa o Erevos ver a economia de bateria nem o Modo de Pouca Energia,
  então eles não estão ali. Depois de cada nova versão assinada, a tela abre sozinha quando falta algo de que as
  mensagens, as chamadas ou os dados precisam. Em outro navegador (Chrome, Firefox) é igual, com as configurações
  desse navegador.
- **Os backups** são feitos à mão: **Fazer um backup** salva o backup e os arquivos dele pelo menu de compartilhamento (Arquivos,
  iCloud Drive ou outro app). Um navegador só entrega um arquivo depois de um toque, então não há backups automáticos.
- **As mensagens de voz** gravadas num iPhone são AAC; elas tocam em todo lugar.
- **A Apple** faz o Safari e poderia mudá-lo, como com qualquer app num iPhone.

## No Sailfish OS {#sailfish}

Num celular com Sailfish OS, o Erevos é um app próprio: o mesmo app que no navegador, mostrado pelo motor de navegador
do próprio Sailfish dentro de uma janela do Sailfish, com o código dele instalado junto com o app e não buscado de um
servidor. Ele conversa por um servidor, criptografado de ponta a ponta como no celular, e guarda os contatos, as
mensagens e as configurações dele selados do mesmo jeito.

1. Permita apps de fora da Jolla Store: **Configurações → Software não confiável → Permitir software não confiável**.
2. Copie \`erevos-sailfish-aarch64.rpm\` para o celular (Downloads) e toque nele em **Arquivos**, depois em
   **Instalar**. Por um terminal (Modo de desenvolvedor) é \`pkcon install-local erevos-sailfish-aarch64.rpm\`.
   Precisa do Sailfish OS 5 na versão de 64 bits (aarch64).
3. Defina um bloqueio com senha (no Erevos, **Configurações** → **Privacidade e segurança** → **Bloqueio e segunda
   senha**). Veja abaixo por que ele importa aqui.
4. Defina o servidor e adicione contatos como no celular, veja [Conversar por um servidor](#relay).

- **O que só o Android faz:** Bluetooth, Wi-Fi Aware, Wi-Fi Direct{~, LoRa e SMS| e LoRa}. A mesma rede Wi-Fi funciona aqui também,
  como num computador: veja [Conversar com um celular por perto](#nearby). O firewall do Sailfish OS já deixa entrar a
  porta dele, a 47905: só um firewall que você mesmo deixou mais rígido precisa de uma regra para ela. O resto é igual:
  espaços e a segunda senha, conversas ocultas, mensagens de voz, conversas importadas e backups.
- **Onde ele guarda as coisas:** em \`~/.local/share/erevos\` no celular, selado como no celular. O Sailfish não tem
  chaveiro para apps, então o keystore fica guardado ali como está, legível pelo seu usuário, e portanto por qualquer
  app que rode como você: é o bloqueio com senha que o sela.
- **Os backups** vão para \`Documents/Erevos\` no celular, à mão ou todo dia; copie-os de lá para um cartão de memória
  ou outro dispositivo. **Salvar** põe uma foto ou arquivo em Downloads.
- **As chamadas** tocam enquanto o Erevos está à vista, com um toque próprio: dois toques curtos a cada 3 segundos, e
  o celular vibra onde puder, até a chamada ser atendida ou terminar. Uma chamada que chega antes de você tocar no
  Erevos desde que ele abriu pode aparecer sem som.
- **Enquanto está fechado:** com um espaço aberto, um pequeno ajudante do Erevos espera no servidor enquanto o Erevos não
  está à vista ou está fechado, e não pega nada. Uma notificação diz só quantas mensagens chegaram, nunca de quem nem
  o quê, e uma chamada toca com o toque do celular, como o perfil dele define, por 45 segundos no máximo; um toque em
  qualquer uma das duas abre o Erevos. As conversas ocultas não dizem nada então. Bloquear o espaço o para, e depois
  de reiniciar o celular ele volta a esperar só quando o Erevos abre o espaço. Como o resto do Erevos aqui, vai
  direto, sem Tor. Cada espera acorda o celular mais ou menos uma vez por minuto, como no Android.
- **Testado até agora** no motor de navegador do Sailfish (Gecko 91) num computador, conversando com um navegador por
  um servidor. A mesma rede Wi-Fi foi testada contra a do computador, num computador. Ainda não num celular com Sailfish.

## Atualizações {#updates}

O Erevos só pergunta ao GitHub por atualizações quando você toca no botão, como no Fasouli: uma verificação
regular contaria ao GitHub, todo dia, que este celular ou computador tem o {=Erevos}. No Android ele também avisa quando
sai uma versão nova, sem perguntar ao GitHub, como diz **Aviso quando sai uma versão nova** abaixo. Para atualizar:

1. Abra **Configurações** → **Geral** → **Atualizações** (ou **Procurar atualizações** no fim da primeira tela deste
   guia).
   Ela mostra a versão que você tem, como **Erevos 2.0.0**.
2. Toque em **Procurar atualizações**. O GitHub então vê o endereço de internet deste aparelho, nada mais; no Android
   o servidor do app web também, que guarda a assinatura da atualização feita no computador de versões. Enquanto tudo
   no espaço passa pelo Tor (**Tudo** no Tor), o Erevos não verifica, pois isso contornaria o Tor.
   Com o **Pelo Tor** ligado, nesta tela (desligado a menos que você o ligue), ele pergunta só ao servidor do app web,
   pelo Tor, e não ao GitHub: o GitHub não é consultado e nada vê o endereço. É mais lento e espera enquanto o Tor
   inicia; e funciona também enquanto tudo no espaço passa pelo Tor.
3. Quando há uma versão nova: no Android toque em **Instalar**. Ela é baixada, conferida com a versão publicada (o
   tamanho e o SHA-256 dela), e o instalador do Android abre: toque em **Instalar** ali. A partir do Android 14, o Android só
   pergunta se deve instalar, o Erevos fecha, e uma notificação diz quando a versão nova está pronta; as chamadas sobre a
   tela de bloqueio ficam como você as deixou. Com a calculadora no lugar do Erevos, ou com as notificações do Erevos
   desligadas, nenhuma chega: abra o Erevos de novo um pouco depois. Se você sair do Erevos antes de o Android perguntar,
   ele pergunta quando você voltar. O Erevos só a oferece depois
   que o computador de versões, que guarda a chave dele offline, assinou essa compilação e o SHA-256: quem tomasse a
   conta do GitHub sozinho não conseguiria instalar um APK próprio. Até lá ele diz que a versão saiu mas ainda não foi
   assinada. Quando não é possível acessar o servidor do app web, ele diz isso, com o motivo, e quando a assinatura
   ali não confere, diz isso: em ambos os casos nada é instalado. Um download cuja conexão não traz nada durante algum
   tempo recomeça sozinho, do início, três vezes ao todo; depois o Erevos avisa, e nada é instalado. Na primeira vez,
   o Android pede para permitir instalar apps pelo Erevos. Num computador e no Sailfish OS, **Abrir a página de
   download** abre a página de versões: pegue o arquivo que o Erevos indica, o do pacote que você tem, e atualize como
   na tabela abaixo.
   Pelo Tor, uma versão nova é avisada, mas não baixa aqui, pois o pacote dela é maior do que o Tor do Erevos aguenta:
   desligue o **Pelo Tor** por um momento para instalar, ou baixe pela página de versões no Tor Browser.

[~] **O app web** (num iPhone, ou num navegador) se atualiza sozinho: uma nova versão assinada começa na próxima vez
que o Erevos abrir, e **Configurações** → **Privacidade e segurança** → **Este app web** → **Procurar atualização**
procura na hora. **Nunca apague o Erevos da tela de início, nem os dados dele no navegador, para atualizá-lo: os
contatos, as mensagens e as configurações dele vão junto, e só um backup os traz de volta.**

Uma versão como **4.0.0-rc.1** é uma versão de teste anterior à 4.0.0 (uma versão candidata): instala e atualiza como
qualquer outra, e a 4.0.0 vem depois dela.

### Erevos, Erevos+ ou Erevos Lite, e betas {#update-channel}

No Android, **Atualizações** diz também quais versões são oferecidas a este celular:

- **Próxima atualização**: **Erevos Lite** (as conversas e chamadas do próprio Erevos, nada mais; versões 3.2.x),
  **Erevos** (suas próprias conversas, o Telefone, os SMS e a Coleção; versões 3.0.x) ou **Erevos+** (tudo isso, com
  Telegram, Messenger, Signal, Session, Matrix, XMPP e Nostr; versões 3.1.x). No início está escolhida a que você tem.
  Cada uma é um app à parte, com seus próprios dados, então escolher outra é uma mudança, não uma atualização:
  **Procurar atualizações** a encontra e pergunta **Mudar para o …**. Este Erevos faz então uma cópia de tudo,
  criptografada, aqui no telefone (cada espaço, com seus contatos, mensagens e configurações{~, e os arquivos da Coleção, também quando fica fora dos backups, a não ser que o servidor WebDAV dela os tenha todos inteiros}), e o Android instala o
  outro app ao lado deste, se ele ainda não estiver lá. Abra-o dentro de um dia: ele pergunta se deve trazer suas
  conversas e as pega; nada sai do telefone. Os espaços abrem depois com suas senhas, como após qualquer restauração.
  Os SMS e chamadas do telefone ficam no telefone: torne o novo app o app de SMS e de telefone, se você os usa. Desde
  que a mudança é feita, o app antigo não recebe nem envia nada e só mostra a mudança, para que não fique lá nenhuma
  mensagem que o novo não tenha; **Cancelar a mudança** o abre como antes. Se a pergunta do Android não apareceu ou você disse não, **Instalar** ali pergunta de novo.
  Quando o novo a pega, o antigo oferece
  **Apagar tudo aqui** e **Desinstalar**; uma mudança não feita em um dia é apagada, e o app antigo abre como antes.
  Um app novo já configurado também pergunta, e o que ele traz toma o lugar de tudo o que tem. A mudança precisa de
  espaço livre no telefone para uma cópia de tudo: o Erevos avisa antes quando não basta. A versão do F-Droid não tem
  **Procurar atualizações**, então não pode começar uma mudança: use os [Backups](#backup).
- **Versões beta**: desativado, só as versões normais são oferecidas. Ativado, as betas também (como
  **7.0.1-beta.1**): saem antes, para teste, e podem ter problemas. Uma beta vem com ele ativado. Desative para sair
  das betas: a próxima versão normal com número de build maior que a beta que você tem é instalada por cima e mantém
  tudo, sem desinstalar.

O Erevos+ precisa do Android 8.0 ou mais recente: num celular mais antigo ele não pode ser escolhido, e o celular fica
no Erevos.

O aviso de nova versão segue a mesma escolha. O computador das versões assina cada edição e suas betas à parte, então
uma nunca é instalada como outra.

### Novidades {#whats-new}

**Configurações** → **Geral** → **Novidades** (também **Novidades** em **Atualizações**) diz em poucas palavras o que
cada versão mudou, a mais nova primeiro, só pelo número dela; a versão que você tem diz **Esta versão**. Cada versão
acrescenta a sua. O CHANGELOG do código-fonte conta cada mudança por inteiro.
Cada versão, lá como aqui, diz primeiro o que muda **Para você**, o que você vê e usa, e depois o que mudou
**Nos bastidores**: correções, velocidade, bateria e segurança por dentro.

Depois de uma atualização, na primeira vez que o Erevos abre, uma linha do Erevos acima das conversas avisa: um toque
abre **Novidades**, **✕** fecha. **Depois de uma atualização** → **Não dizer nada** em **Novidades** desliga. Uma
instalação nova não diz nada.

### Aviso quando sai uma versão nova {#release-notice}

No Android, uma vez por dia, o Erevos pergunta ao servidor do LPHL se saiu uma versão nova.
Quando saiu, **Erevos** aparece no topo das conversas, fixado, com o ícone dele: **Saiu o Erevos 3.3.0. Toque para ver
o que há de novo e atualizar.**, marcado até você abri-lo, e uma notificação diz também **Saiu o Erevos 3.3.0**. Toque
em qualquer um para ir a **Atualizações**, depois em **Procurar atualizações**. Ele some assim que você tem essa versão.

- **Só quando assinada:** ela só conta depois que o computador de versões assinou tanto a compilação quanto o nome
  dela, a mesma assinatura que deixa **Atualizações** instalá-la. Então ele aparece assim que essa versão pode ser
  instalada, e o servidor sozinho não consegue inventar uma.
- **Só no servidor do LPHL:** um espaço só pergunta enquanto usa o servidor do LPHL e não manda tudo pelo Tor (**Tudo** no
  Tor): o servidor então não vê nada que já não veja. Um espaço em outro servidor, ou sem servidor, não pergunta nada; ali
  **Procurar atualizações** avisa você.
  A chave **Pelo Tor** em **Atualizações**, uma só para este aviso e para **Procurar atualizações**, só neste celular,
  faz com que ele pergunte pelo Tor: o servidor então não vê o endereço do celular, e um espaço que manda tudo pelo
  Tor também pergunta. Uma versão nova é avisada, mas só se instala com a chave desligada.
- **Para desativar:** **Configurações** → **Geral** → **Atualizações** → **Avise-me quando sair uma versão nova**.
- Funciona a partir da versão que o tem: a anterior não diz nada. Não na versão do F-Droid, que o F-Droid
  atualiza.

**Por quê:** para que ninguém precise olhar no GitHub, um por um, por cada versão nova, e o GitHub nunca fique sabendo
quais celulares têm o Erevos: o servidor consultado é o mesmo com que o celular já fala, e o que ele diz só vale com a
assinatura do computador de versões, guardada offline.

O resto desta seção é para atualizar à mão.

**Onde estão as versões novas:** na página de versões do Erevos, \`https://github.com/azzinder/erevos-releases/releases\`. A mais nova fica no topo, como **Erevos 2.0.0**, com um arquivo para
cada sistema. As cinco mais novas ficam ali.

**Confira o arquivo** se puder, num computador: cada versão tem \`SHA256SUMS\`, e na pasta com os arquivos baixados
\`sha256sum -c --ignore-missing SHA256SUMS\` deve dizer **OK** para cada um.

**Faça um backup antes** (**Configurações** → **Dados e dispositivos** → **Backups** → **Fazer um backup**), veja
[Backups](#backup). Uma atualização mantém tudo, mas um backup custa um minuto e cobre qualquer surpresa.

| Em | Como atualizar |
| --- | --- |
| **Android** | **Configurações** → **Geral** → **Atualizações** → **Procurar atualizações** → **Instalar**, ou à mão: abra a página de versões no celular, toque em \`erevos-android.apk\`, depois em **Instalar**. Ele se instala por cima do que você tem e mantém tudo. Permita instalar pelo navegador uma vez, quando o Android pedir. |
| **Linux, baseado em Arch** | \`sudo pacman -U erevos-linux-x86_64.pacman\` |
| **Linux, AppImage** | Substitua o \`erevos-linux-x86_64.AppImage\` antigo pelo novo e torne-o executável. |
| **macOS** | Abra \`erevos-macos.dmg\` e arraste o Erevos para Aplicativos, **Substituir**. Depois permita-o de novo em **Ajustes do Sistema → Privacidade e Segurança → Abrir Mesmo Assim**. |
| **Windows, instalado** | Feche o Erevos e rode o novo \`erevos-windows-x64-setup.exe\`: ele se instala por cima do que você tem. O Windows pode avisar de novo: **Mais informações**, depois **Executar assim mesmo**. |
| **Portátil, Windows e Linux** | No Erevos: **Configurações** → **Geral** → **Atualizações** → **Procurar atualizações** → **Atualizar o pendrive**. Ele baixa a nova versão no pendrive, para Windows e Linux juntos, só a aceita se a chave das versões a assinou, e abre de novo como a nova versão; a pasta \`data\` fica como está. Ou à mão: feche o Erevos, descompacte o novo \`erevos-portable-x64.zip\` e mova a pasta \`data\` da pasta Erevos antiga para a nova. O \`.exe\` portátil das versões anteriores guardava suas coisas no computador, em \`%APPDATA%\\Erevos\`: rode em vez disso o \`erevos-windows-x64-setup.exe\`, que as encontra lá, ou faça um backup e restaure-o no novo portátil. |
| **Sailfish OS** | Toque em \`erevos-sailfish-aarch64.rpm\` em **Arquivos**, depois em **Instalar**, ou \`pkcon install-local erevos-sailfish-aarch64.rpm\`. |
| **iPhone, navegador** | Nada a fazer: o app web pega sozinho uma nova versão assinada quando abre, veja [Num iPhone](#iphone). |

- **Contatos, conversas e configurações ficam** em todo sistema: eles moram na pasta própria do Erevos, não no app.
- **Android, na primeira vez pela página de versões:** um Erevos compilado num computador para testes é assinado com
  outra chave, e o Android se recusa a instalar por cima dele (**App não instalado**). Faça um backup, desinstale o
  {=Erevos}, instale o da página de versões e restaure o backup. Depois disso, cada atualização se instala por cima.
- **O {=Erevos} do F-Droid**, quando estiver lá, é atualizado pelo F-Droid: as **Atualizações** dele mostram a versão e
  dizem isso, sem **Procurar atualizações**. Ele é assinado com a mesma chave que o Erevos da página de versões: o
  F-Droid compila de novo cada versão a partir do código e distribui o arquivo assinado da página de versões só quando
  a própria compilação sai igual. Assim cada um se instala por cima do outro e tudo fica: para trocar, instale o
  outro, da mesma versão ou de uma mais nova. O do F-Droid não tem **Procurar atualizações**, nem **De um telefone
  próximo**, nem backups para o Google Drive: ao trocar para ele, isso para, e volta com o outro.
- **Nunca uma mais antiga:** não instale uma versão mais antiga por cima de uma mais nova. Os dados dela podem estar
  numa forma que a mais antiga não consegue ler. Restaure no lugar um backup feito com essa versão mais antiga.
- **Uma versão que não tem o seu sistema** diz isso nas notas: aquela compilação falhou, então pegue a versão anterior.

## O Erevos para um telefone próximo {#give-app}

Sem internet, um telefone Android com o {=Erevos} pode dá-lo a um telefone ao lado, em **Configurações** → **Geral** →
**Dar o Erevos a um telefone próximo** (também em **Atualizações**). Os dois telefones devem estar na mesma Wi-Fi, ou o
outro no hotspot deste: ligue antes o hotspot nas configurações do Android.

1. **No telefone que dá:** toque em **Iniciar**. Aparece um código QR, com o tamanho do pacote, e abaixo os endereços
   para digitar num navegador em vez dele.
2. **Num telefone sem o {=Erevos}:** escaneie o código com a câmera dele. O navegador dele abre uma página, servida pelo
   telefone que dá, com **Baixar o Erevos**: baixe e abra o arquivo, e o Android o instala. Na primeira vez, o Android
   pede para permitir instalar apps desse navegador. A página mostra o SHA-256 do pacote e o do certificado dele: devem
   ser os que o telefone que dá mostra em **Para comparar**.
3. **Num telefone com um {=Erevos} mais antigo:** abra em vez disso **Configurações** → **Geral** → **Atualizações** →
   **De um telefone próximo** e fotografe o código. O Erevos baixa o pacote e abre o instalador do Android só se o
   SHA-256 dele for o do código, se for o Erevos, assinado com o mesmo certificado do Erevos de lá, e mais novo.

- **Por quanto tempo:** o telefone que dá o serve enquanto a tela dele aparece, dez minutos no máximo, e para antes
  com **Parar**. Ele responde só num endereço aleatório que ninguém adivinha, só a telefones da própria rede, e com
  nada além do pacote e da página dele: nenhuma conversa, contato ou configuração vai junto.
- **O que ele não pode conferir por você:** o navegador só baixa. Um telefone com um Erevos alterado mostraria o
  próprio certificado, então quando tiver internet compare o certificado com o do site ou da página de versões do
  Erevos. O próprio Erevos, em **Atualizações**, recusa um pacote assinado de outra forma.
- **Não de uma loja:** um {=Erevos} instalado em partes, como algumas lojas instalam, não pode ser dado inteiro e diz
  isso. O {=Erevos} do F-Droid, assinado com a mesma chave, é dado como qualquer outro, mas diz isso na tela dele e na
  página: no outro telefone também só o F-Droid vai atualizá-lo depois, e um Erevos lá que não seja do F-Droid
  pergunta antes de instalá-lo. O Erevos do F-Droid não recebe nada em **Atualizações**: o F-Droid o atualiza.
- Só no Android. Qualquer um na mesma rede que veja o código também pode baixar o Erevos; não há mais nada para pegar.

**Por quê:** onde a internet está cortada, ou vigiada, ou um telefone nem chega ao site, o Erevos ainda pode passar de
mão em mão, e o telefone que o recebe pode conferir que é o verdadeiro.

## As telas de teste {#tests}

Três telas em **Configurações** → **Para testes** servem para testar as conexões, passo a passo.

- **Teste de rádio (Android):** **Permissões** pede ao Android o que o rádio precisa, **Iniciar** e **Parar** ligam e
  desligam o Bluetooth e o Wi-Fi Aware, **Enviar olá** envia uma mensagem de teste simples para o Teste de rádio do
  celular por perto (uma conversa não a mostra), e o **Registro** mostra o que aconteceu.
- **Teste do servidor (Wi-Fi):** **Criar fila** cria uma fila num servidor e mostra dois IDs. Dê o **ID de remetente** ao
  celular que escreve para você, e guarde o **ID de destinatário** só para você. **Enviar** e **Receber** movem as
  mensagens à mão.

> Com um só celular você ainda pode testar uma conversa pelo servidor: as suas conversas e as suas **Conversas ocultas**
> têm cada uma a sua própria fila no servidor e as suas próprias chaves. Crie as duas filas no mesmo servidor, toque em
> **Compartilhar meu link de contato** numa e copie-o, depois adicione-o na outra, e escreva nos dois sentidos. O link
> próprio de uma conversa é recusado como contato.

**Registro para testes** anota, quando você o ativa, o que o Erevos faz e os erros que encontra, para que uma falha
possa ser achada: nunca o que diz uma mensagem ou um arquivo, nem nomes, números, endereços ou chaves. Fica só neste
telefone, criptografado no espaço onde você o ativou, por 24 horas, e só anota enquanto esse espaço está aberto, nada
enquanto houver conversas ocultas abertas; desativado, tudo é apagado. **Compartilhar** o envia, como texto, para o app
que você escolher, por exemplo para uma conversa com quem procura a falha. Também anota cada vez que o Erevos, em primeiro plano, fica travado meio segundo ou mais, e depois de quê, para encontrar uma tela lenta. Diz o que o segurou, e por quanto tempo: a criptografia, o armazenamento do telefone, ler e escrever o que guarda, desenhar a tela ou outra coisa, e nada disso enquanto há conversas ocultas abertas. E quando uma foto ou um arquivo começa a ir ou a chegar, e como terminou: a rede, mais ou menos o tamanho e quanto demorou, nunca o nome nem de quem é. E quão suaves estão as conversas: quanto uma conversa levou para mostrar suas mensagens e, a cada rolagem com o dedo, os quadros por segundo, o quadro mais lento e quantos foram lentos, com quantas mensagens a conversa tem, nunca qual conversa. E a rapidez de tudo: uma vez por minuto, do que rodou nele, quantas vezes e quanto demorou (uma mensagem enviada, o caminho dela até este celular, o aviso de que a sua chegou, uma foto enviada ou recebida, a resposta do servidor, a abertura de uma conversa), nunca para quem.

## O que está protegido hoje {#privacy}

O Erevos diz claramente o que protege e o que ainda não protege.

| O quê | Hoje | Em breve |
| --- | --- | --- |
| **Conta, número de telefone, e-mail** | Nenhum é necessário. Os contatos são pares de filas de servidor de mão única. | |
| **Contatos e os nomes, chaves, configurações de servidor e visual deles** | Selados no celular com a chave de cada espaço. | |
| **Mensagens por um servidor** | Criptografadas de ponta a ponta: PQXDH com ML-KEM-768 para começar, depois o double ratchet. O servidor não consegue lê-las, e depois que os dois celulares receberam uma mensagem um do outro, ele também não consegue distingui-las por conversa: cada uma é selada mais uma vez para o celular a que se destina. Ele vê quais são mensagens que alguém lê, quais são comunicação entre celulares, e quais são chamadas que tocam, como cada uma diz. Ainda não auditado. | Uma auditoria externa. |
| **Mensagens para um celular por perto** | Criptografadas de ponta a ponta, do mesmo jeito que pelo servidor. Quem escuta por perto consegue saber que há celulares com o {=Erevos} perto uns dos outros, e quando e quanto eles enviam; na mesma rede Wi-Fi, qualquer um nela também, e pelo Wi-Fi Direct qualquer um que entre na própria rede Wi-Fi dos celulares. Até o celular do seu contato ser conhecido, os outros celulares com o {=Erevos} conectados por perto recebem as suas mensagens curtas, seladas. | |
| **Mensagens levadas por outros celulares** | Seladas duas vezes: de ponta a ponta para o seu contato, e para o servidor dele. Um celular que leva uma vê para que servidor ela vai, quando, e de que tamanho; não de quem ela é nem para quem. O servidor dele vê para que servidor ela vai, e esse servidor vê o servidor de quem a leva, não o celular dele. Guardadas seladas no celular, três dias no máximo: as dos outros num arquivo do celular, cujo tamanho mostra mais ou menos quantas são; as suas no seu espaço, seladas com a chave dele. As conversas ocultas nunca são levadas. | |
| **Mensagens por LoRa** | Criptografadas de ponta a ponta, do mesmo jeito que pelo servidor. Qualquer um com um rádio, a quilômetros, consegue saber que o seu envia, quando e quanto, e o sinal dele pode ser rastreado até onde ele está. O Erevos impede o seu rádio de dizer o nome dele e onde está (função Client hidden, GPS desligado, sem posição fixa) a menos que você deixe; ele ainda responde a um rádio que pergunta o nome dele. Todo Erevos na malha recebe as suas mensagens LoRa, seladas. | Definir o nome do rádio pelo Erevos. |
[~] | **Mensagens por SMS, quando nada mais funciona** | Criptografadas de ponta a ponta, como pelo servidor, em SMS de dados ocultos. Desativado até você ativar. A operadora vê qual número escreveu para qual, quando e quantos SMS; nunca o que foi escrito. Cada uma custa o que custa um SMS. | |
| **Quem fala com quem** | O servidor vê endereços IP, IDs de fila, e quando e quanto. Com um segundo servidor, o seu servidor nunca vê o seu endereço. De um lugar emprestado no servidor de um contato, cada servidor para o qual você envia o vê. [Pelo Tor](#tor), depois que você o ativa, com **Mensagens** nenhum servidor o vê para o que você escreve, e com **Tudo** também para imagens e arquivos; com pontes, para onde o Tor está bloqueado, a rede só vê uma ponte. O broker e os servidores STUN do Snowflake veem o seu endereço. | O Tor num computador. |
| **A conexão com o servidor** | TLS, e dentro dele, assim que a chave do servidor é conhecida, um canal para essa chave: o servidor prova que a tem a cada conexão, e o token e cada pedido vão criptografados para ela, então alguém no meio com um certificado para o nome do servidor não consegue se passar por ele. Um servidor que provou a chave dele uma vez nunca mais é acessado sem ela. Um servidor mais antigo que este app funciona como antes, e **Como você se conecta agora** diz isso. A primeira chave vem do servidor na primeira vez que ele é consultado, ou de um link de contato: quem estiver no meio nessa primeiríssima vez poderia dar uma própria. Com um servidor tão novo quanto este app também é pós-quântico: uma nova chave ML-KEM a cada conexão. [A própria chave do servidor](#relay). Não auditado. | A chave do nosso servidor embutida no app, e nos convites. |
| **Textos pelo Nostr** | Criptografados de ponta a ponta como por um servidor, depois embrulhados mais uma vez para uma chave que o seu contato deu só àquela conversa, assinados por uma chave feita só para aquele texto. Os servidores do Nostr veem quando e de que tamanho, e que uma chave que não nomeia ninguém recebe um texto; o seu celular lê todas as chaves dele numa só conexão, pelo Tor quando o Tor está ativado, então um servidor pode saber que elas são lidas juntas, e de onde só com o Tor desativado. O seu servidor só os vê como reserva, e um sino para as conversas ocultas. [Pelo Nostr](#nostr). | |
[~] | **SMS** | Um SMS comum é lido pela operadora, como todo SMS. Para um número ligado a um contato do Erevos, ele vai pelo Erevos no lugar. Um convite oculto é mais um SMS curto que a operadora vê. | |
| **Os contatos do celular** | Nos próprios contatos do Android, não selados pelo Erevos, como em todo app de contatos: todo app com permissão para lê-los os vê, e uma conta (Google) pode sincronizá-los. O Erevos não os envia a lugar nenhum. Um arquivo .vcf salvo a partir deles fica fora do Erevos, sem selo.{~ As chamadas e os SMS de um contato são lidos do próprio registro de chamadas e dos SMS do celular só para mostrar o histórico dele, e não ficam guardados em lugar nenhum.} | |
| **Contatos guardados só no Erevos** | Selados com a chave do espaço, ou com a das conversas ocultas para os delas, num arquivo para todos os espaços cujo tamanho mostra mais ou menos quantos há no total, não de quem são; as fotos deles cada uma num arquivo próprio. Nunca nos contatos do Android. Um arquivo .vcf salvo a partir deles, também os das conversas ocultas, fica fora do Erevos, sem criptografia. As chamadas{~ e os SMS} para eles passam pelo celular, e aparecem no registro de chamadas{~ e nos SMS} dele. | |
[~] | **Chamadas telefônicas** | Chamadas telefônicas comuns: a operadora as leva e pode ouvi-las, como em todo app de telefone. O Android guarda o histórico de chamadas, não selado pelo Erevos, como para todo app de telefone; o Erevos o lê, e os favoritos, para mostrá-los, apaga dele só as chamadas que você apaga, e não guarda cópia. O chip escolhido para cada número é selado no espaço; as respostas rápidas, e o que está bloqueado (só prefixos, IDs de grupo e horários, os mesmos para todo espaço), ficam guardados no celular, sem selo. | |
| **Conversas importadas** | Seladas no espaço para o qual foram trazidas, as fotos e os arquivos delas também, cada um nos seus pedaços, como um arquivo de uma conversa. O tamanho do arquivo, e quantos pedaços há, dizem mais ou menos quanto foi importado, não de onde. | As fotos e os arquivos do Viber, e arquivos acima de 4 GB. |
| **Histórico de mensagens** | Guardado no celular, selado no espaço dele, sem limite, em páginas do mesmo tamanho misturadas para todos os espaços. Só o quanto tudo ocupa aparece, não a que espaço pertence. Apagar dos dois celulares, e as mensagens temporárias, dependem do {=Erevos} do outro celular. | |
| **Mensagens por perto** | Abertas só no espaço que tem o contato. Uma para outro espaço espera na memória, seis horas no máximo, até esse espaço abrir. Uma para conversas ocultas só abre enquanto elas estão abertas, ou recebem fechadas, e o espaço nunca fica sabendo que um contato delas está por perto. | |
| **Mensagens de voz** | Criptografadas de ponta a ponta pelo servidor ou por perto, em pedaços: o servidor, ou quem escuta por perto, consegue saber mais ou menos quanto cada uma dura. Cada som é selado num arquivo próprio; quantos arquivos há, e os tamanhos deles, mostram mais ou menos quantas estão guardadas, não em que espaço. Fora do selo no cache só enquanto toca. | Arquivos de som todos de um mesmo tamanho. |
| **Fotos e arquivos** | Criptografados de ponta a ponta, pelo armazenamento de arquivos do servidor, em pedaços de um mesmo tamanho: o servidor vê quantos e quando, e assim mais ou menos o tamanho. O seu servidor vê o seu endereço, como nas mensagens; o contato os pega pelo próprio servidor dele. As fotos perdem o lugar, o celular e a hora, a menos que sejam enviadas como arquivo; um arquivo mantém o que diz por dentro. Selados no celular nos seus pedaços, mostrados a partir da memória. As cópias salvas ficam fora do Erevos. Os backups os incluem, selados com a senha do backup, em arquivos próprios. Com **SPEED**, podem ir direto para o celular do contato, que vê então o seu endereço; nenhum servidor tem então o arquivo, exceto uma cópia que espera no seu para os seus dispositivos conectados, ou no do contato para os dele. | |
| **Num computador** | Selado como no celular, na pasta própria do app. O keystore dele é selado com o chaveiro do sistema (no Windows, a chave da sua conta); num sistema Linux sem um, o Erevos não guarda nada a menos que seja iniciado com \`--plain-secrets\`, e então o guarda como está. | |
| **Backups** | Selados com uma senha própria, contêm cada espaço como está selado no celular, com as fotos, os arquivos e as mensagens de voz dele em arquivos próprios ao lado do backup. Os nomes deles dizem que são um backup do Erevos, e a quantidade e o tamanho deles mostram mais ou menos quanto está guardado. Os backups automáticos guardam a senha deles no celular. Vão para um servidor só se você adicionar um: bytes aleatórios com nomes aleatórios, de tamanhos arredondados; o servidor vê sua conta e quando, e seu endereço a não ser que vão pelo Tor. | |
| **Marcas ✓✓ e ✓✓✓** | O celular do contato fica sabendo quando o seu recebeu e leu as mensagens dele, criptografado. Em um grupo que não é público, o celular de quem enviou a mensagem também fica sabendo. O servidor, ou quem escuta por perto, vê mais uma mensagem pequena. | Uma opção para não avisar quando você lê. |
| **Impressão digital ou rosto (Android)** | Desativado a menos que seja ativado. Abre só o espaço da primeira senha: a chave dele selada no Android Keystore, utilizável só logo depois de uma verificação forte de impressão digital ou rosto, e descartada quando elas mudam. Alguém que detém você pode usar o seu dedo. | |
| **Avisos (Android)** | Em segundo plano: "Erevos – Ready for calls and messages" (não na tela de bloqueio), "Incoming call" ou "Incoming video call" – "Open Erevos to answer", e "New message" ou quantas chegaram; quando o Android ou a senha o param, "Closed by Android" ou "Locked" – "Open it to receive calls and messages again"; um lembrete, "Reminder" ou quantos; uma versão nova, "Erevos X is out", ou que ela está pronta, "O Erevos foi atualizado para X". Nunca quem nem o quê. Num celular bloqueado, o aviso das mensagens diz só "Erevos". As conversas ocultas que podem dizer isso mostram o mesmo aviso, contado com o resto: quem o vê e não encontra nada novo pode adivinhar que há mais. Como app de telefone, o aviso de uma chamada telefônica nomeia quem liga, também sobre a tela de bloqueio, como faz o de todo app de telefone, mas nunca por um nome que só as conversas ocultas conhecem: uma chamada de um dos contatos delas mostra o número. | |
| **Widget{~ e Telefone} (Android)** | O widget, depois de adicionado, mostra quantas {~chamadas perdidas, SMS não lidos e |}mensagens novas há, nunca de quem nem o quê.{~ O Telefone abre sem a senha só se você deixar: então qualquer um com o celular desbloqueado na mão vê as chamadas e os favoritos que o Android guarda, só com os nomes dos contatos do celular.} | |
| **Chamadas** | Criptografadas de ponta a ponta (DTLS-SRTP, com a chave enviada na conversa criptografada). Entre dois {=Erevos} novos o bastante, os quadros dela são também criptografados de novo com uma chave combinada na conversa: pós-quântica. Com **ANONYMOUS**, pelo servidor de chamadas: o celular do seu contato não vê o seu endereço IP; o servidor que o roda vê o de ambos os celulares, quando e por quanto tempo, e quanto passa. Com **SPEED**, direto de celular para celular onde pode, senão pelo servidor de chamadas: o celular do seu contato vê o seu endereço nos dois casos, e os servidores auxiliares também. Na mesma rede Wi-Fi, cada celular vê o endereço do outro. Com **INVISIBLE** não há chamadas. Os servidores veem quando uma chamada começa a tocar. | Tocar no app web enquanto fechado. Chamadas por Bluetooth (o walkie-talkie funciona ali). |
| **Conversas em grupo** | Criptografadas de ponta a ponta com MLS (RFC 9420); membros tirados não leem nada depois. A cópia de cada membro é selada à parte, então os servidores não conseguem saber quem está num grupo; cada servidor ainda vê uma mensagem chegar a uma fila. Os membros veem as chaves e os endereços de servidor uns dos outros. Fotos, arquivos e mensagens de voz passam pelo armazenamento de arquivos do servidor de quem envia, como para um contato, e ficam ali 14 dias. Não auditado. | |
| **Chamadas em grupo** | Voz e vídeo, criptografados de ponta a ponta entre cada dois celulares na chamada (DTLS-SRTP, com as chaves enviadas na criptografia do grupo). Num grupo pós-quântico, entre {=Erevos} novos o bastante, também pós-quânticas. Pelo servidor de chamadas, nenhum celular vê o endereço IP de outro; o servidor que o roda vê o de cada celular, quando e por quanto tempo, e quanto passa. Todo membro, na chamada ou não, fica sabendo quem está nela. Os servidores veem quando uma começa. | Vídeo com mais de quatro pessoas, por um servidor; mais de oito pessoas. |
| **Grupos públicos** | Como as conversas em grupo, e qualquer um com o link pode pedir para entrar e ler a partir de quando for aceito. Os pedidos chegam ao servidor do dono selados para o celular do dono: o servidor vê quantos e quando, não de quem. Os membros veem os nomes escolhidos uns dos outros, chaves feitas só para aquele grupo, endereços de servidor e IDs de remetente de fila. Não auditado. | |
| **Prévias de links** | Desativadas a menos que sejam ativadas. Então, quando você envia um link, o seu celular busca a página dele direto do site, que vê o seu endereço IP e quando, não para quem é a mensagem. A prévia vai dentro da mensagem criptografada; o celular que a recebe não busca nada. Com o **Pelo Tor** ligado, a página é buscada só pelo Tor e o site não vê o seu endereço IP. Nenhuma enquanto o espaço manda tudo pelo Tor, a menos que o **Pelo Tor** esteja ligado; nas conversas ocultas só com a opção própria da posição delas. | |

## Transparência {#transparency}

O que o servidor por trás do Erevos (lphl.nekten.eu) guarda, e o que já lhe foi pedido. Esta página sai dentro de cada
versão, então é assinada com a versão, como o app.

**Pedidos de autoridades.** Até esta versão: nenhum. Nenhuma autoridade, tribunal ou empresa pediu dados sobre alguém
que usa o {=Erevos}, e ninguém foi solicitado a guardar silêncio sobre um pedido assim. Se este parágrafo um dia sumir,
ou não disser mais "nenhum", tome isso como um sinal. **Por quê:** um pedido que vem com uma ordem de silêncio não
pode ser contado, mas uma frase que deixa de ser escrita pode ser notada. Isso só funciona enquanto ela for renovada:
cada versão a diz de novo.

O que o servidor guarda, e por quanto tempo:

| O quê | Por quanto tempo |
| --- | --- |
| **Mensagens que esperam**, criptografadas de ponta a ponta | Até serem pegas, 14 dias no máximo. |
| **Fotos e arquivos**, criptografados, em pedaços | Como as mensagens: até serem pegos, 14 dias no máximo. |
| **Mensagens enviadas para mais tarde**, criptografadas | Até chegar o horário delas. |
| **Filas**, IDs aleatórios sem nome | Até o celular delas ficar 180 dias sem usá-las. |
| **Linhas de acesso**: para cada celular, o SHA-256 do token dele e um nome: letras e números ao acaso para um convidado a partir do Erevos 6.0.0 (antes, o que quem convidou digitou), ou o nome de usuário do LPHL para quem entrou com LPHL | Até a linha ser tirada. |
| **Endereços de push do app web**, para avisos enquanto o app web está fechado | Até serem desativados no app web. |

O que ele não guarda:

- **Nenhuma lista de conexões.** O servidor não escreve nenhum registro de quem se conectou nem de quando, e o servidor
  web na frente dele e do app web não guarda nenhum registro de acesso desde 24 de outubro de 2026. Os erros são
  registrados, e um erro pode citar um endereço.
- **Nenhum contato, nome ou número de telefone.** Ele não tem nenhum para guardar.

O que ele ainda vê enquanto roda: os endereços IP que se conectam, quando as mensagens chegam e saem, e de que tamanho
são, como diz [O que está protegido hoje](#privacy). Durante uma chamada pelo servidor de chamadas, os endereços IP dos
celulares nela.

**Cópias.** A pasta do servidor tem backup todo dia, com as mensagens que esperam ainda criptografadas de ponta a ponta.
As cópias guardam o que a tabela acima lista, pelo tempo que são mantidas.

**Outros que veem algo:** a empresa de hospedagem (netcup), que roda a máquina e a rede dela, e a Hetzner, que hospeda
a outra máquina da LPHL, onde as cópias diárias ficam criptografadas; o login do LPHL
(Authentik), que vê cada entrada com LPHL; e, para o app web com avisos enquanto fechado, o serviço de push do
navegador (Apple, Google ou Mozilla), que vê que chegou um aviso, nunca o quê.

**Cada promessa e sua verificação:** a página [O que o Erevos promete](https://github.com/azzinder/Erevos/blob/main/docs/promises.md) (em inglês) diz o que o Erevos promete sobre suas mensagens, com
o código que cumpre cada promessa e a verificação que falha se ela deixar de ser cumprida. Não é uma auditoria.

## Licença {#licence}

**Erevos, by azzinder.** Copyright © 2026 azzinder.

O Erevos é software livre, com a GNU Affero General Public License, versão 3 ou qualquer versão posterior
(AGPL-3.0-or-later): qualquer pessoa pode usá-lo, estudá-lo, compartilhá-lo e alterá-lo. Quem compartilha o Erevos,
alterado ou não, ou roda um Erevos alterado para outros através de uma rede, deve cumprir essa licença e compartilhar
o código-fonte da sua versão com quem a recebe.

### Condições adicionais

Pela seção 7 da licença, estas condições valem também para o Erevos:

- **O nome do autor.** Cópias e versões alteradas mantêm o aviso "Erevos, by azzinder" na parte Sobre o Erevos do app,
  [O que é o Erevos](#about).
- **Uma versão alterada diz isso.** Ela diz claramente que foi alterada, e não se apresenta como o Erevos original.
- **O nome e o logo.** A licença não dá direito ao nome "Erevos" nem ao seu logo: uma versão alterada que é dada a
  outros recebe outro nome.

### Sem garantia

O Erevos é oferecido na esperança de que seja útil, mas **sem nenhuma garantia**: nem mesmo de que possa ser vendido, ou
de que sirva a uma finalidade específica. A licença diz mais.

### Quem o fez

O Erevos é feito com **engenharia agêntica dirigida por pessoas (human-directed agentic engineering)**: azzinder define
o projeto, os limites, o que cada mudança deve fazer e quando está pronta; as ferramentas de IA escrevem, rodam as
verificações e corrigem.

O Erevos é projetado, dirigido e mantido por azzinder, que escolheu as funções dele e como elas funcionam, o modelo de
segurança e a estrutura, o testa em dispositivos reais e decide o que entra em cada versão. Ferramentas de IA foram
usadas amplamente para escrever o código e os textos, sempre por instruções e a partir do projeto de azzinder.

As partes feitas por outros mantêm os seus próprios autores e licenças, veja
[Feito com o código aberto de outros](#about). Os textos completos vêm com o código-fonte do {=Erevos}: \`AUTHORS.md\`,
\`CREDITS.md\` e a pasta \`LICENSES\`. Cada cópia do Erevos traz também o ficheiro \`NOTICES.txt\`, com a licença do Erevos, o \`AUTHORS.md\` e cada pacote de que o Erevos é feito, cada um com o texto da sua licença: dentro da app Android, na pasta das apps de computador e Sailfish, e na app web em \`/NOTICES.txt\`. A própria licença está em
[gnu.org](https://www.gnu.org/licenses/agpl-3.0.html).

**Por quê:** uma licença livre só protege você se você puder lê-la. Ela diz o que você pode fazer com o Erevos, e o que
quem o altera deve a você.

Esta parte também abre em **Configurações** → **Geral** → **Licença**.

## O que vem por aí {#coming}

A criptografia de ponta a ponta já está aqui, pelo servidor e pela conexão por perto, e a maior parte do que segue é
construída sobre ela.

- **Mais formas de manter contato:** as pontes do Tor, para onde o Tor está bloqueado, já estão aqui, veja
  [Pelo Tor](#tor). Próximo: o Tor num computador.
  - **Rádios LoRa (Meshtastic):** já estão aqui, veja [Por um rádio LoRa](#lora). Próximo: definir o nome do rádio
    pelo Erevos.
  - [~] **SMS:** o Erevos como app de SMS já está aqui, com fotos MMS, MMS em grupo e dois chips, veja [SMS](#sms).
  - [~] **Telefone:** o Erevos como app de telefone já está aqui, com a própria tela de chamada, veja [Telefone](#phone).
  - **E-mail, códigos QR, USB, NFC:** para quando nada mais passa.
- **Chamadas:** as chamadas de voz e de vídeo já estão aqui, e no Android elas tocam em segundo plano, veja
  [Conversar por um servidor](#relay), e também um walkie-talkie que funciona até por Bluetooth.
- **Grupos:** as conversas em grupo, com fotos, arquivos e mensagens de voz, e as chamadas de voz e de vídeo em grupo
  já estão aqui, veja [Conversas em grupo](#groups). Próximo: vídeo com mais de quatro pessoas, por um servidor para o
  qual a chamada passa sozinha, ainda criptografada de ponta a ponta.
- **Trazer as suas conversas:** o Telegram e o WhatsApp já entram, com as fotos e os arquivos deles, e o Viber com as
  palavras, veja [Conversas importadas](#import). Próximo: as fotos e os arquivos do Viber.
- **Mais sistemas:** grupos públicos e chamadas em grupo também nos dispositivos conectados; a conta, as chamadas e os
  grupos dela já estão num computador, veja [Dispositivos conectados](#devices). Linux, macOS e Windows já estão aqui,
  veja [Num computador](#desktop), o iPhone pelo navegador, veja [Num iPhone](#iphone), e o Sailfish OS, veja
  [No Sailfish OS](#sailfish); e os backups também, veja [Backups](#backup).

## Perguntas {#faq}

### Esqueci a minha senha.

Não há como recuperá-la. O Erevos não guarda nada que possa abrir os seus dados sem ela. Só se o desbloqueio com
[impressão digital ou rosto](#lock) estiver ativado ele ainda abre o primeiro espaço: defina uma senha nova ali com
**Alterar senha**.

### Um contato que está perto nunca mostra "Por perto".

- Escreva para ele: os celulares descobrem quem é quem pela primeira mensagem que
  chega por perto. Só contatos são encontrados, então adicionem um ao outro primeiro.
- Mantenha um espaço aberto nos dois celulares: o Erevos na tela, ou em segundo plano com **Em segundo plano** em
  **Receber e tocar**.
- Verifique se o Bluetooth está ligado (e, no Android 12 e anteriores, a localização), e se o Erevos pode encontrar
  dispositivos por perto (configurações do Android → Apps → Erevos → Permissões).
- Aproxime os celulares. Se um deles não tem Wi-Fi Aware, eles se encontram por Bluetooth, que demora mais para
  começar.
- Ou conecte os dois a uma mesma rede Wi-Fi, ou ao hotspot de um celular, com **Encontrar Erevos na mesma rede
  Wi-Fi** ativado. Algumas redes Wi-Fi públicas mantêm os dispositivos nelas separados: ali não tem como funcionar.
  Sem rede Wi-Fi em comum, **Criar uma rede Wi-Fi com celulares por perto** deixa que eles criem uma (Android 10 e
  posteriores); dê a isso até um ou dois minutos.

### Nada chega pelo LoRa.

- Os dois rádios precisam da mesma região e do mesmo primeiro canal (nome e chave) no app Meshtastic, e de estar ao
  alcance um do outro, ou de rádios no meio.
- **Rádio LoRa**, em **Configurações** → **Servidor e redes**, deve dizer **Conectado**. Se não disser, feche o app
  Meshtastic: um rádio se conecta a um app de cada vez.
- Só vão textos, e só quando o servidor não está acessível e nenhum celular está perto.
- Na UE um rádio só pode enviar uma certa quantidade a cada hora: depois de muitas mensagens, ele espera.

### Um código de contato não foi adicionado.

Um contato em outro servidor precisa de um link com a chave desse servidor, que os links de um {=Erevos} atualizado têm: a
linha abaixo da conversa nomeia esse servidor. Um código de um {=Erevos} mais antigo não tem chaves e é recusado: peça um
novo.

### O servidor pode ler as minhas mensagens?

Não. As mensagens por um servidor são criptografadas de ponta a ponta, e só os dois celulares têm as chaves. O servidor
ainda vê quais filas são usadas, e quando e quanto chega ([Rodar o seu próprio servidor](#own-relay)). Compare o número
de segurança, como em [Conversar por um servidor](#relay), para ter certeza de que ninguém está no meio. Nada foi auditado
ainda.

### Por que o Erevos não pede o meu número de telefone?

Porque nada precisa dele. Cada contato é um par de filas de servidor de mão única, então nenhum servidor tem uma lista de
quem conhece quem.

### Funciona num iPhone ou num computador?

Num computador, sim: Linux, macOS e Windows, veja [Num computador](#desktop).
Num iPhone, sim, pelo navegador, como um app web, veja [Num iPhone](#iphone).
`;
