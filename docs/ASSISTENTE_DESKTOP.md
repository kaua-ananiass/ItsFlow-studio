# Criar blocos pelo mini assistente

O assistente Sync substitui a antiga aba **Gravador inteligente** no Studio. A interface, os comandos exclusivos e os destinos de orientação dessa aba foram retirados; captura de tela, reconhecimento e criação dos blocos normais continuam disponíveis pelo assistente e pelo mapa. O arquivo legado `gravador_inteligente.py` permanece separado no repositório para compatibilidade com uso direto, sem ser iniciado pela interface do Studio.

Na página **Inicial**, abra uma automação e clique em **Demonstrar no desktop**. O **Sync** aparece em um notch centralizado no topo do monitor do Studio, com a mesma esfera de pensamento do chat. Uma aura suave acompanha as bordas desse monitor. O painel abre abaixo do notch, com uma transição, e pode ser recolhido novamente. Sua conta ChatGPT deve estar conectada para as análises; o rascunho continua utilizável se a IA falhar.

Ao iniciar a demonstração, o chat mostra a animação da esfera e confirma a abertura em verde. A aura entra em uma sequência sincronizada: topo a partir do centro, laterais descendo e parte inferior fechando o contorno. Depois de aproximadamente 2,3 segundos, permanece apenas o brilho suave. A entrada se repete ao acionar **Demonstrar no desktop**, sem reiniciar em cada abertura do notch. A preferência de movimento reduzido elimina essa sequência. A abertura não envia a mensagem que estiver no campo do chat.

O notch fica ancorado no topo, substituindo a antiga janela arrastável. Clique na esfera/nome para expandir ou recolher. O ícone de câmera permite selecionar uma região diretamente. Durante o recorte, a aura continua visível e o notch mostra **Capturando área…**, com varredura animada. Nesse estado, os cliques passam pelo notch para o seletor e o teclado permanece no recortador, permitindo cancelar com **Esc**. Ao concluir, a captura volta à análise e configuração; ao cancelar, o notch retorna ao estado normal. A aura usa quatro janelas estreitas, sem foco e com passagem de cliques; se não for possível habilitar a passagem, a borda correspondente não é exibida. Notch e aura são excluídos das capturas do Windows e se ocultam ao fechar o assistente.

## Selecionar a área sem acionar o programa

1. Clique em **Selecionar área**. A mini janela se oculta e abre o recortador de tela do Studio.
2. Arraste sobre um botão, campo ou mensagem. **Esc** cancela. A seleção ocorre sobre uma imagem da tela: não aciona o aplicativo por baixo.
3. O recorte é analisado e aparece na mesma tela da conversa, sem abas. Primeiro escolha **1 clique**, **2 cliques**, **Reconhecer**, **Validação** ou **Preencher campo**. A sugestão da IA só é aplicada quando você escolhe.
4. Na etapa seguinte, defina o nome e a finalidade. Ela pode ser escrita no campo ou explicada no chat. Para preenchimento, informe também o texto ou variável; para validação, as regras de cada resultado.
5. Em **Continuar para reconhecimento**, escolha **Somente imagem** ou **Imagem + texto OCR**. No OCR, informe o texto esperado, aperte **Ajustar região do OCR** e arraste sobre esse texto na prévia. O retângulo define a região de leitura relativa à imagem; não modifica o ponto do clique. Nas ações de clique, um clique simples na prévia ajusta o ponto da ação.
6. **Concluir etapa** mostra a miniatura e a revisão. **Enviar etapas ao mapa** salva os blocos. Se quiser montar mais etapas antes, use **Próxima área**. **Voltar** permite revisar as escolhas; a conversa continua disponível em toda a sequência.

Este modo não instala gravadores globais de cliques ou de texto digitado. Para navegar de verdade até outra tela, opere o programa normalmente fora da seleção e depois selecione o próximo alvo.

## Comportamentos definidos

| Opção | Ao executar o fluxo |
| --- | --- |
| 1 clique | Reconhece a imagem e clica uma vez no ponto configurado. |
| 2 cliques | Reconhece a imagem e executa dois cliques no ponto configurado. |
| Reconhecer | Confirma a imagem sem clicar; continua quando encontra e para se não encontrar. |
| Validação | Reconhecimento sem clique para uma situação específica. Configure o que ocorre **quando aparecer** e **se não aparecer**. |
| Preencher campo | Cria dois blocos: reconhecer/clicar no campo e escrever o texto fixo ou `{{VARIAVEL}}` informado. A revisão mostra o alvo e o conteúdo a preencher. |

Por padrão, **Validação** para a automação quando encontra a imagem e continua quando não a encontra. As duas regras podem ser alteradas para Continuar ou Parar. Essa distinção permite tratar uma mensagem eventual sem exigir sua presença em todas as execuções.

O ponto de clique começa no centro do recorte. Nas opções de clique e preenchimento, clique **na imagem da miniatura** para ajustá-lo. Isso muda apenas a configuração: não clica no programa. Reconhecimento e Validação exibem **Sem clique** e não mostram um ponto de ação.

## Confirmar e salvar no mapa

A miniatura aparece ao configurar o reconhecimento e, na revisão final, mostra as regras “se encontrar” e “se não encontrar”. Alterar um bloco concluído exige concluir novamente. Uma finalidade é obrigatória; para preenchimento, também é obrigatório definir o texto ou variável. O nome e a finalidade não são usados como texto a digitar. O texto esperado no OCR é independente desses campos; ele é obrigatório quando OCR está ativo. O reconhecimento desktop com OCR usa a imagem de referência e a região relativa configurada, preservando o comportamento de clicar ou apenas reconhecer.

O botão **Configurar etapa**, junto ao contador no rodapé, abre o rascunho, **Descartar última**, **Atualizar destino** e **Enviar etapas ao mapa**. O envio cria uma seção **Demonstração Desktop** com os blocos reais de reconhecimento/texto, sem executar a automação. Após a confirmação do Studio, o painel recolhe ao notch, a esfera sinaliza o salvamento e o assistente prepara um novo rascunho para a mesma automação, com a revisão atualizada do mapa. Clique na câmera para capturar o próximo alvo; não é necessário fechar o assistente. Um novo identificador impede que o próximo envio seja confundido com o anterior. Se o envio falhar, a etapa permanece editável e não é descartada.

Se você editou o mapa no Studio, atualize o destino e revise antes de enviar. A automação ativa precisa continuar sendo a mesma. A importação verifica a revisão e evita duplicar uma demonstração já enviada.

## Retomar e limites

Fechar a caixa preserva o rascunho por automação na pasta de dados do aplicativo, em `desktop-demonstrations`. Depois de enviar ao mapa, o próximo rascunho é preparado automaticamente, sem encerrar a sessão. A mini janela ajusta seu tamanho ao monitor; em telas menores, a área interna permite rolagem sem esconder o campo de conversa.

O mini assistente usa reconhecimento visual do desktop mesmo quando o alvo é do Chrome. Não transfere automaticamente DOM, tabelas ou rotas da extensão. Esses recursos continuam disponíveis pelos mapeamentos Chrome existentes. Atalhos, loops, planilhas e outras ações além das opções acima continuam sendo configurados pelos editores do mapa.

Somente o recorte selecionado e as explicações são enviados à IA; a tela completa usada localmente pelo recortador não é enviada. Evite incluir informações confidenciais na região escolhida. O processo de captura não recebe tokens nem credenciais da conta: pede ao Studio as análises por um canal local. Interpretar visualmente um controle é uma sugestão, não garantia da sua finalidade; a confirmação é explícita.

## Verificações de desenvolvimento

### Executar pela biblioteca do notch

O botão de play no notch abre a aba **Automações**, ao lado de **Construir** e **Testar blocos**. Ela usa os mesmos nomes, categorias, contadores e datas da biblioteca do Studio. Use a busca para localizar um processo e **Virar** para ver um mapa simplificado das seções Desktop/Chrome e seus blocos. Arraste o fundo ou use o zoom para navegar. Virar um card não abre a automação no editor nem troca seus recursos.

**Executar** usa a execução assistida existente do Studio, com monitor, atraso inicial, linha do loop e modo da janela configurados ali. Antes de abrir o processo escolhido, o Studio salva as edições pendentes do mapa atual. Fluxos com planilha usam o modo de loop; os demais executam uma vez. Uma prévia alterada desde o flip exige atualização antes de executar pelo verso do card. Durante o disparo, os botões ficam bloqueados para evitar duplicidade; automações vazias e execução simultânea são recusadas.

O painel recolhe ao iniciar e o notch de execução mostra os estados e a miniatura do alvo. A consulta à biblioteca e a execução não apagam o rascunho de construção. Esse rascunho permanece vinculado à automação em que foi iniciado; para voltar a enviá-lo depois de executar outro processo, reabra sua automação de destino no Studio.

Testes: `python -m unittest tests.test_companion_automation_library`, `node --test tests/test_companion_automation_launch.cjs` e `node scripts/check_companion_automations.cjs` (execução simulada, sem cliques em programas reais).

### Notch durante a execução

O notch inclui uma miniatura de 44 × 40 px da referência do bloco atual, inclusive durante as etapas Chrome. A imagem é carregada do recurso local do projeto e trocada junto com a identificação do bloco; etapas sem imagem não mantêm a miniatura anterior. Esse acompanhamento não utiliza IA. A aba **Ao vivo** foi removida; a seleção do monitor e o botão **Atualizar telas** permanecem nas configurações da execução assistida.

A execução iniciada pelo Studio mantém o notch do Sync visível sobre o desktop e o Chrome, sem capturar cliques ou aparecer nas capturas do reconhecimento. Ele mostra o número e o nome do bloco, o ambiente atual e o estado: procurando em ciano, encontrado/concluído em verde, não encontrado/falha em vermelho e validação em amarelo. A aura do desktop acompanha a entrada nesse ambiente; no Chrome, o notch permanece visível enquanto a extensão executa na guia vinculada.

O executor envia `EXECUTION_STATE` e o Studio recebe `PROGRESS_JSON` com a identidade do bloco/loop. A extensão entrega os estados pelo canal existente `chain_status`, em uma fila limitada para preservar os passos rápidos entre consultas. Os resultados verde/vermelho têm uma breve permanência visual, sem atrasar a automação. Conclusão, falha e parada são mostradas antes do recolhimento; um temporizador de uma execução anterior não pode ocultar o notch de uma nova execução.

Depois de atualizar estes arquivos, reinicie o dev do Studio e recarregue a extensão em `chrome://extensions` para ativar o acompanhamento por bloco no Chrome.

Na aba **Testar blocos**, selecione **Na tela** e escolha **Procurar em** antes de testar. A lista mostra resolução e tela principal; a última escolha fica lembrada neste computador. O teste usa coordenadas físicas do monitor, inclusive telas à esquerda/acima da principal, e não amplia a busca para outro monitor. **Atualizar telas** detecta desconexões ou mudança de resolução: selecione outra tela antes de testar. O teste **No Chrome** continua vinculado à guia da extensão. A escolha afeta apenas os testes do assistente e não altera o bloco salvo nem o monitor da execução da automação.

### Ligações visuais entre blocos

Na etapa **Qual é a finalidade?**, o mini mapa mostra os blocos e seções já salvos. Arraste a saída verde **Quando aparecer** ou a vermelha **Se não aparecer** até o bloco de destino. Também é possível clicar no resultado e depois no bloco, ou usar Tab e Enter. Arraste o fundo para navegar, use os botões de zoom/centralização ou a roda do mouse. Escape cancela a ligação em andamento sem remover as ligações salvas.

Cada resultado também permite **Continuar** ou **Parar** sem selecionar um destino. As duas rotas aparecem na revisão final e são aplicadas aos blocos reais, inclusive às regras individuais de OCR. Para preencher um campo, o salto de sucesso ocorre depois da digitação. A importação confere revisão, número e identidade do bloco de destino antes de copiar recursos ou salvar; um bloco removido/substituído precisa ser reconectado. As conexões dos blocos existentes são preservadas. Não há uso de IA para conectar os resultados.

Teste específico: `python -m unittest tests.test_companion_visual_routes`. O teste visual `node scripts/check_desktop_companion.cjs` cobre arrastar a corda, conectar a segunda saída, mover o fundo e centralizar o mini mapa.

- `npm run chat:build` e `npm run chat:check`, em `tauri_gerador`.
- `cargo check --locked`, em `tauri_gerador/src-tauri`.
- `python -m unittest tests.test_desktop_assistant tests.test_chrome_demonstration tests.test_map_paths -q`.
- `node scripts/check_desktop_companion.cjs`: notch recolhido, expansão, seleção, imagem, cinco comportamentos, região OCR, âncora, Validação, confirmação e importação com IPC/modelo simulados.
- `node scripts/check_universal_chat.cjs`: integração com o chat do Studio e transições de conclusão.

Os testes não realizam cliques reais nos programas do usuário nem consomem a conta ChatGPT.
