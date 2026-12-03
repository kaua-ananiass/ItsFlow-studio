# Atualiza??o itsflow ? assistente e execu??o (03/12/2026)

A execu??o escolhida no assistente transforma a mesma janela no notch de acompanhamento. N?o abre outro notch sobre o assistente. Ao concluir, falhar ou parar, retorna ao assistente recolhido com o rascunho preservado. Atualiza??es atrasadas do gravador n?o podem esconder, redimensionar ou reabrir esse painel durante a execu??o.

## Funcionalidades

- Biblioteca de automa??es no notch com busca, cards com flip e mapa simplificado das se??es. A pr?via n?o troca a automa??o aberta.
- In?cio protegido: salva edi??es pendentes, confere a revis?o da pr?via e bloqueia disparos duplicados ou automa??es vazias.
- Estado do bloco e miniatura do alvo durante Desktop e Chrome; encontrado em verde, falha em vermelho e valida??o em amarelo.
- Liga??es visuais de sucesso/falha no mini mapa, com trajetos que evitam atravessar os cards e destinos validados antes da importa??o.
- Sele??o de monitor nos testes e na execu??o. Os testes respeitam a regi?o f?sica escolhida, inclusive coordenadas negativas.
- Progresso estruturado com bloco, sequ?ncia e itera??o. A aba Ao vivo sai da navega??o; arquivos de suporte permanecem para compatibilidade.

## Commits da branch

1. **`e7fa0c5` ? feat(mapa): conectar validacoes visuais pelo mini mapa**
   Adiciona ligacoes de sucesso e falha, previews dos blocos e trajetos que evitam atravessar os cards. Valida os destinos ao importar a demonstracao.

2. **`7a37437` ? fix(ocr): limitar testes ao monitor selecionado**
   Lista monitores e preserva a escolha do teste. Repassa a regiao fisica ao reconhecimento, inclusive coordenadas negativas, sem ampliar a busca para outra tela.

3. **`66d88c1` ? feat(execucao): publicar estado e alvo do bloco atual**
   Emite estados de reconhecimento, validacao e resultado com identidade do bloco. Respeita a tela escolhida na captura e no posicionamento da janela.

4. **`0a707fc` ? feat(chrome): transmitir feedback ordenado da automacao**
   Encaminha estados dos blocos pela ponte chain_status com fila limitada. Inclui identificacao de tela e preserva resultados rapidos entre consultas.

5. **`130dd86` ? feat(studio): integrar progresso estruturado e escolha de tela**
   Interpreta PROGRESS_JSON preservando bloco, sequencia e iteracao. Mantem a escolha de monitor nas configuracoes e retira Ao vivo da navegacao principal.

6. **`c95efa0` ? feat(assistente): escolher automacoes com cards e preview do mapa**
   Adiciona biblioteca ao notch com busca, cards com flip e mapa simplificado navegavel. A consulta da previa preserva a automacao aberta e o rascunho.

7. **`7609440` ? fix(notch): transformar o assistente na mesma janela de execucao**
   Reutiliza a janela do assistente e bloqueia atualizacoes atrasadas do gravador durante a execucao. Restaura o assistente recolhido ao finalizar, sem duplicar notches ou perder o rascunho.

8. **`42ad5bd` ? fix(studio): iniciar pelo assistente com validacao de revisao**
   Salva edicoes pendentes antes da troca de automacao e recusa previews desatualizadas, mapas vazios e disparos simultaneos. Propaga falhas reais de inicio para o assistente.

9. **`be68cdb` ? build(studio): atualizar bundles do assistente e do notch**
   Recompila as interfaces distribuidas a partir dos componentes compartilhados, incluindo biblioteca, mapa de rotas, feedback e transicao de notch. Mantem os avisos de licenca.

10. **docs(itsflow): documentar assistente, execu??o e valida??o da branch**
    Atualiza este resumo, o guia do assistente, o README e o hist?rico da extens?o. Cada commit cont?m descri??o no pr?prio Git.

## Valida??o

- 64 testes Python de biblioteca, demonstra??o, rotas, importa??o, assistente e feedback passaram.
- 5 testes Python adicionais de monitor de execu??o passaram.
- 11 testes Node de rotas, feedback Chrome, in?cio protegido e transforma??o/restaura??o do notch passaram.
- Teste de interface da sele??o de monitor passou.
- Verifica??es visuais automatizadas da biblioteca e do assistente passaram, incluindo flip, navega??o e preserva??o do rascunho.
- `npm run chat:check` e `npm run chat:build` passaram.
- `cargo check --locked --quiet` passou com `TAURI_CONFIG={"bundle":{"resources":[]}}` nesta c?pia de revis?o, que n?o cont?m o instalador Python local ignorado pelo Git. Esta verifica??o valida o c?digo nativo; n?o ? uma compila??o de instalador NSIS.

Os testes de in?cio simulam a execu??o: n?o efetuam cliques nem lan?amentos em programas reais. O teste real da automa??o do usu?rio e a gera??o de instalador n?o fazem parte desta publica??o.

## Como usar ap?s atualizar

1. Reinicie o dev ou compile novamente o Studio para carregar a parte nativa.
2. Recarregue a extens?o no Chrome para ativar o feedback por bloco.
3. Abra o assistente, clique em executar e escolha uma automa??o na biblioteca.
4. O mesmo notch acompanha a execu??o e depois retorna ao assistente.

A vers?o 4.0.0 e o hist?rico de releases da main foram preservados. Esta branch n?o inclui dados pessoais de automa??es, capturas, credenciais, instaladores nem caches.
