export type ManualChapterId = '01' | '02' | '03' | '04' | '05' | '06' | '07';

export type ManualAccentKey = 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet' | 'sky';

export interface ManualChapterMeta {
  id: ManualChapterId;
  title: string;
  shortDesc: string;
  subtitle: string;
  icon: string;
}

export interface ManualPillar {
  title: string;
  desc: string;
  accent: ManualAccentKey;
}

export interface ManualFlowStep {
  step: string;
  title: string;
  sub: string;
  accent: ManualAccentKey;
}

export interface ManualInstallColumn {
  title: string;
  browser: string;
  accent: ManualAccentKey;
  steps: string[];
}

export interface ManualTabOverviewRow {
  num: string;
  name: string;
  group: string;
  purpose: string;
}

export interface ManualTabGuideData {
  num: string;
  name: string;
  group: string;
  accent: ManualAccentKey;
  purpose: string;
  bullets: string[];
  tip: string;
  diagram?: 'novoCulto' | 'aprendizado' | 'repeticao' | 'cargos';
}

export interface ManualRuleRow {
  rule: string;
  accounting: string;
  reports: string;
}

export interface ManualFaqItem {
  q: string;
  a: string;
}

export const MANUAL_CHAPTERS: ManualChapterMeta[] = [
  {
    id: '01',
    title: 'Visão Geral e Como Funciona',
    shortDesc: 'Fluxo offline + nuvem, indicadores do topo e seletor de ano.',
    subtitle: 'A proposta do aplicativo, o funcionamento offline-first e os indicadores exibidos no topo da tela.',
    icon: 'dashboard',
  },
  {
    id: '02',
    title: 'Instalação no Celular e no Computador',
    shortDesc: 'Passo a passo atualizado para Android, iPhone/iPad e computador.',
    subtitle: 'Adicione o aplicativo com o ícone "Gestão de Culto" para abrir em tela cheia e usar mesmo sem internet.',
    icon: 'install_mobile',
  },
  {
    id: '03',
    title: 'Conta na Nuvem e Acesso Compartilhado',
    shortDesc: 'Cadastro próprio, Google, e-mail compartilhado e recuperação de senha.',
    subtitle: 'Como criar seu próprio login, entrar com Google, recuperar a senha e organizar o acesso entre os gestores.',
    icon: 'cloud_sync',
  },
  {
    id: '04',
    title: 'Mapa Rápido das 13 Abas',
    shortDesc: 'Tabela clicável de consulta e rotina sugerida semanal e mensal.',
    subtitle: 'Visão geral de todo o menu lateral para localizar rapidamente onde realizar cada tarefa.',
    icon: 'map',
  },
  {
    id: '05',
    title: 'Guia Detalhado de Cada Aba',
    shortDesc: 'Cada um dos 13 módulos explicado de forma contínua e prática.',
    subtitle: 'Explicação contínua e prática dos recursos, campos, filtros e boas práticas de cada tela do sistema.',
    icon: 'menu_book',
  },
  {
    id: '06',
    title: 'Regras Padrão no Sistema',
    shortDesc: 'Alpendre, dias especiais, Quinta-feira, Culto Profético e Dons.',
    subtitle: 'Critérios aplicados automaticamente para manter estatísticas, escalas e relatórios fiéis à realidade dos cultos.',
    icon: 'rule',
  },
  {
    id: '07',
    title: 'Dúvidas Frequentes e Suporte',
    shortDesc: 'Respostas diretas para acesso, offline, relatórios e backups.',
    subtitle: 'Respostas objetivas para as situações mais comuns no dia a dia.',
    icon: 'help_outline',
  },
];

export const MANUAL_INTRO_TEXT =
  'O aplicativo Gestão de Culto apoia a organização completa dos cultos em um único ambiente: reúne o registro de louvores, textos bíblicos, escalas de obreiros, culto profético, dons espirituais, presença (incluindo EBD), aprendizado de hinos, taxa de repetição e emissão de relatórios pastorais gerais e individuais.';

export const MANUAL_PILLARS: ManualPillar[] = [
  {
    title: '100% Funcional Sem Internet',
    desc: 'Os registros ficam gravados na memória do celular (LocalStorage e IndexedDB), permitindo o uso completo mesmo sem sinal ou Wi-Fi.',
    accent: 'emerald',
  },
  {
    title: 'Conta Própria e Nuvem Opcional',
    desc: 'Crie ou acesse uma conta com e-mail e senha ou Google para sincronizar os dados entre aparelhos com mesclagem automática e privada.',
    accent: 'indigo',
  },
  {
    title: 'Catálogos 2018, 2027 e CIAS',
    desc: 'Acervo integrado com identidade musical cruzada: a mesma música é reconhecida entre as edições sem gerar duplicidade nas estatísticas.',
    accent: 'amber',
  },
  {
    title: 'Relatórios em PDF, Excel e WhatsApp',
    desc: 'Gere resumos rápidos de culto, planilhas Excel de frequência e dons, imagem do registro e Relatório Pastoral completo em PDF ou ZIP.',
    accent: 'sky',
  },
];

export const MANUAL_FLOW_STEPS: ManualFlowStep[] = [
  { step: '1', title: 'No Culto', sub: 'Registre tudo\nmesmo sem sinal', accent: 'indigo' },
  { step: '2', title: 'No Aparelho', sub: 'Gravação imediata\nna memória interna', accent: 'emerald' },
  { step: '3', title: 'Com Internet', sub: 'Envio automático\nse estiver logado', accent: 'amber' },
  { step: '4', title: 'Outros Aparelhos', sub: 'Mesclagem segura\nsem perder dados', accent: 'sky' },
];

export const MANUAL_HEADER_INDICATORS: [string, string][] = [
  ['Nome da igreja (topo)', 'Toque no nome ou no ícone de lápis para personalizar; esse título sai nos relatórios pastorais e no cabeçalho do app.'],
  ['100% Salvo no Aparelho', 'Modo local ativo (sem login ou sem internet). Todos os registros permanecem salvos no celular.'],
  ['Nuvem Conectada', 'Conta conectada e sincronizada com o servidor.'],
  ['Sincronizando...', 'Enviando ou recebendo atualizações entre aparelhos da mesma conta.'],
  ['Salvo Local - Envio Pendente', 'Registro garantido no aparelho; será enviado automaticamente assim que houver internet.'],
  ['Erro Conexão', 'Oscilação temporária de rede. Os dados locais continuam intactos e seguros.'],
  ['Ciclo / Ano dos Dados', 'Seletor presente nas abas de análise para consultar um ano específico ou Geral (Todos).'],
];

export const MANUAL_INSTALL_COLUMNS: ManualInstallColumn[] = [
  {
    title: 'Android',
    browser: 'Chrome / Samsung / Edge',
    accent: 'emerald',
    steps: [
      'Abra fora do WhatsApp/Instagram (use o navegador diretamente).',
      'Chrome: toque no ícone de instalar no topo ou em ":" -> "Adicionar à tela inicial" -> "Instalar" (não "Criar atalho").',
      'Samsung Internet: toque nas 3 linhas -> "Adicionar página a" -> "Tela inicial".',
      'Edge: toque nas 3 linhas -> "Adicionar ao telefone" e confirme.',
    ],
  },
  {
    title: 'iPhone / iPad',
    browser: 'Safari / Chrome / Edge',
    accent: 'indigo',
    steps: [
      'Abra o site do app no Safari (ou Chrome/Edge no iOS 16.4+), nunca pelo app interno do WhatsApp.',
      'Toque em "Compartilhar" (quadrado com seta para cima; ou dentro do menu "...").',
      'Role as opções e toque em "+ Adicionar à Tela de Início" (se não aparecer, verifique em "Editar Ações").',
      'Mantenha "Abrir como App da Web" ligado (se aparecer) e toque em "Adicionar".',
    ],
  },
  {
    title: 'Computador',
    browser: 'Chrome / Edge / Safari',
    accent: 'sky',
    steps: [
      'Chrome: ícone de instalar na barra de endereço ou ":" -> "Transmitir, salvar e compartilhar" -> "Instalar página como app".',
      'Edge: ícone na barra ou "..." -> "Apps" -> "Instalar este site como um app".',
      'Safari (Mac): menu "Arquivo" -> "Adicionar ao Dock".',
      'Confirme para abrir em janela própria como "Gestão de Culto".',
    ],
  },
];

export const MANUAL_INSTALL_NOTE =
  'Se abrir o link pelo WhatsApp ou Instagram, toque primeiro em "Abrir no Safari" ou "Abrir no Chrome" - dentro desses aplicativos a opção de instalar não aparece. Depois de criado o ícone "Gestão de Culto", abra uma vez com internet antes do primeiro culto; nas próximas vezes ele funciona mesmo sem sinal ou em modo avião.';

export const MANUAL_AUTH_INTRO =
  'A sincronização em nuvem é opcional e totalmente privada: cada conta acessa apenas os próprios cultos, listas de louvores, obreiros e configurações. Qualquer equipe pode criar seu próprio acesso diretamente pela tela de login do aplicativo, sem depender de liberação manual.';

export const MANUAL_AUTH_RECOMMENDATION =
  'Prefira criar ou entrar com um e-mail dedicado (em vez de uma conta pessoal). Assim, os gestores responsáveis pelo relatório podem compartilhar as mesmas credenciais, manter o histórico centralizado em um único lugar e garantir continuidade caso a equipe mude.';

export const MANUAL_AUTH_METHODS: [string, string][] = [
  [
    'Criar conta (e-mail e senha)',
    'Na aba "Criar conta", informe o e-mail e uma senha com pelo menos 6 caracteres, confirmando a digitação. Caso a confirmação de e-mail esteja ativa, basta clicar no link recebido na caixa de entrada ou spam antes do primeiro acesso.',
  ],
  [
    'Entrar (e-mail e senha)',
    'Acesse uma conta já cadastrada digitando e-mail e senha. O ícone de olho ao lado do campo permite conferir a senha digitada antes de confirmar.',
  ],
  [
    'Entrar / Cadastrar com Google',
    'Acesso rápido em um toque utilizando uma conta Google. Nenhuma informação pessoal além do identificador básico de autenticação é acessada.',
  ],
  [
    'Esqueci minha senha',
    'Ao acionar essa opção e informar o e-mail cadastrado, um link seguro é enviado para definir uma nova senha diretamente dentro do aplicativo.',
  ],
  [
    'Sincronização entre aparelhos',
    'Com a mesma conta conectada em mais de um celular ou computador, os dados são mesclados automaticamente sempre que houver conexão com a internet.',
  ],
];

export const MANUAL_PRIVACY_NOTE =
  'Os registros pertencem exclusivamente a cada conta: o aplicativo não exibe anúncios, não comercializa dados e não compartilha informações com terceiros. A Política de Privacidade (/privacidade.html) e os Termos de Serviço (/termos.html) ficam disponíveis publicamente no endereço do app.';

export const MANUAL_TABS_OVERVIEW: ManualTabOverviewRow[] = [
  { num: '1', name: 'Novo Culto', group: 'Dia a Dia', purpose: 'Data, Culto Profético, louvores, texto bíblico, escala, dons e frequência.' },
  { num: '2', name: 'Histórico', group: 'Dia a Dia', purpose: 'Consulta por mês, filtros, edição, compartilhamento e Lacunas de Dados.' },
  { num: '3', name: 'Frequência e Dons', group: 'Dia a Dia', purpose: 'Painel de presença, sub-aba de Dons Espirituais e planilhas Excel (.xlsx).' },
  { num: '4', name: 'Hinos Restantes', group: 'Louvores', purpose: 'Hinos ainda não cantados por categoria com cruzamento entre 2018 e 2027.' },
  { num: '5', name: 'Aprendizado', group: 'Louvores', purpose: 'Acompanhamento de hinos em 4 etapas: Fila, Pratica, Corrigir e Sabemos.' },
  { num: '6', name: 'Ranking Hinos', group: 'Louvores', purpose: 'Mais e menos cantados por edição (Todos, Sem Clamor e Clamor).' },
  { num: '7', name: 'Taxa de Repetição', group: 'Louvores', purpose: 'Avaliação de recorrência e intervalo em dias entre repetições.' },
  { num: '8', name: 'Coletâneas', group: 'Louvores', purpose: 'Acervo oficial (2018, 2027 e CIAS) e gestão de louvores avulsos.' },
  { num: '9', name: 'Ranking Obreiros', group: 'Equipe', purpose: 'Atuações por irmão (Portão, Louvor, Palavra e Profético) com datas.' },
  { num: '10', name: 'Sugestão Escala', group: 'Equipe', purpose: 'Apoio equilibrado à escala por dia da semana e função permitida.' },
  { num: '11', name: 'Gerenciar Obreiros', group: 'Equipe', purpose: 'Cadastro, edição de nome e cargo (atualiza histórico) e selo de função.' },
  { num: '12', name: 'Relatório Pastoral', group: 'Relatórios', purpose: 'Relatório Geral e Individual por Obreiro em tela, PDF, ZIP e Zap.' },
  { num: '13', name: 'Backup / Nuvem / Manual', group: 'Sistema', purpose: 'Sincronia, gravação offline, backup JSON, manual no app/PDF e suporte.' },
];

export const MANUAL_ROUTINE: { when: string; action: string; accent: ManualAccentKey }[] = [
  { when: 'Antes do culto', action: 'Consulte Sugestão Escala e Taxa de Repetição ao preparar a escala e o repertório.', accent: 'indigo' },
  { when: 'Durante / após', action: 'Lance louvores, texto bíblico, escala, dons e frequência em Novo Culto (funciona offline).', accent: 'emerald' },
  { when: 'Logo em seguida', action: 'Abra o Histórico e compartilhe o resumo formatado no grupo de WhatsApp.', accent: 'sky' },
  { when: 'Todo fim de mês', action: 'Revise Lacunas de Dados no Histórico e baixe um arquivo .json em Backup / Nuvem.', accent: 'amber' },
  { when: 'Reunião pastoral', action: 'Emita o PDF Geral ou os PDFs Individuais por Obreiro no Relatório Pastoral.', accent: 'violet' },
];

export const MANUAL_TAB_GUIDES: ManualTabGuideData[] = [
  {
    num: '1',
    name: 'Novo Culto',
    group: 'DIA A DIA',
    accent: 'indigo',
    purpose: 'Formulário principal para lançar um novo culto ou editar um registro vindo do Histórico.',
    bullets: [
      'Data e tipo automático: reconhece Segunda (Glorificação), Quarta (Senhoras) e Quinta (Oração). No domingo, permite alternar entre EBD e DOM (noite).',
      'Reunião de Culto Profético: posicionada logo abaixo da data, registra o irmão cadastrado responsável (oculta na EBD e na Quarta-feira das Senhoras; não aceita Visitante nem Transmissão e não sai no compartilhamento rápido dos hinos).',
      'Seleção de louvores com filtros diretos: botões Todos, Coletânea 2018, Coletânea 2027, CIAS e Avulsos ficam acima da busca, com filtro de categoria logo abaixo. Digitar um número com uma edição selecionada filtra somente aquela coletânea.',
      'Contagem anual e alerta pela data do culto: o número de vezes cantadas e os dias desde a última vez consideram apenas o ano da data marcada no formulário (reiniciando na virada de ano), comparando com a data do culto e não com a data de hoje.',
      'Lista ordenada e completa: exibe todos os hinos adicionados com numeração sequencial (#1, #2, #3...), nomes completos dos grupos e reorganização por arrastar e soltar.',
      'Escala com Alpendre: no Portão é possível adicionar vários irmãos e marcar a etiqueta "Alpendre", que permanece identificada nos detalhes e soma junto ao Portão nos relatórios. Na Quinta-feira (Oração), há um único campo Dirigente que preenche Louvor e Palavra automaticamente.',
      'Texto Bíblico em 3 campos: campo Livro com busca inteligente nos 66 livros (sigla ou nome, avançando o foco automaticamente para o capítulo), Cap. numérico com aviso suave se ultrapassar o total do livro, e Versículo(s) com "-" para intervalo (6-10) e "," para separados (6, 10), além de prévia pronta e atalho Texto livre.',
      'Dons Espirituais: logo acima de Frequência, registra se houve dons (Sim/Não) e, quando Sim, a quantidade. Aplica-se a todos os cultos, inclusive Quarta e EBD.',
      'Frequência inteligente: nos cultos normais pede Membros e Visitantes; na EBD separa Adultos e CIAS com soma automática.',
    ],
    tip: 'Você pode salvar o relatório assim que qualquer campo estiver preenchido (mesmo sem louvores) e completar o restante depois pelo Histórico. O rascunho também fica gravado automaticamente.',
    diagram: 'novoCulto',
  },
  {
    num: '2',
    name: 'Histórico & Lacunas de Dados',
    group: 'DIA A DIA',
    accent: 'indigo',
    purpose: 'Reúne todos os cultos registrados, organizados por mês e ano, com busca, relatórios e conferência de preenchimento.',
    bullets: [
      'Busca e filtros combináveis: localize registros por data, obreiro, hino, texto bíblico, tipo de culto ou edição da coletânea.',
      'Ações rápidas em cada culto: Editar (reabre preenchido em Novo Culto), Excluir ou emitir Relatório.',
      'Exportação individual ou em lote: WhatsApp, PDF/Imprimir ou Imagem, apresentando também Culto Profético e Dons Espirituais quando registrados.',
      'Subaba Lacunas de Dados: analisa exclusivamente o ano vigente a partir de 1º de janeiro (sem voltar ao ano anterior) e lista datas sem culto lançado (exceto sexta-feira), bem como cultos sem louvores, sem frequência ou sem obreiro obrigatório.',
      'Preenchimento assistido: toque em uma lacuna para abrir o formulário com data e tipo já definidos, ou ignore feriados e exceções — as datas ignoradas sincronizam automaticamente na nuvem entre os aparelhos da mesma conta.',
    ],
    tip: 'Faça uma revisão mensal em Lacunas de Dados para assegurar que nenhum culto ficou sem lista de hinos ou contagem de presença.',
  },
  {
    num: '3',
    name: 'Frequência e Dons',
    group: 'DIA A DIA',
    accent: 'indigo',
    purpose: 'Painel analítico de presença e Dons Espirituais, com médias, evolução mensal e integração com planilhas Excel.',
    bullets: [
      'Filtros flexíveis: últimos 30, 90, 180 dias, Ano ou Tudo, além de Tipo de Culto e campo de busca.',
      'Visão Geral: Média de Público, Membros, Visitantes, Pico e Menor Presença, acompanhados do resumo de Dons Espirituais.',
      'Sub-aba Dons Espirituais: exibe totais, percentual de cultos com dons, média, gráfico mensal (Total ou %) ao lado da média de presença, divisão por tipo de culto e lista clicável.',
      'Lista Detalhada: inclui a coluna Dons (Sim (X), Não ou "-") com acesso direto para editar o culto.',
      'Excel completo (.xlsx/.xls/.csv): oferece modelo pronto, exportação e importação inteligente com colunas opcionais de Dons Espirituais (quando vêm em branco, os valores já salvos no app são mantidos).',
    ],
    tip: 'A importação de planilhas Excel é segura para atualizar apenas frequência sem apagar dados de dons ou louvores já lançados.',
  },
  {
    num: '4',
    name: 'Hinos Restantes',
    group: 'LOUVORES',
    accent: 'emerald',
    purpose: 'Identifica os hinos ainda não cantados e os já executados, organizados por categoria e percentual de avanço.',
    bullets: [
      'Identidade musical cruzada: reconhece a mesma música entre Coletânea 2018 e 2027 para não listar como pendente um hino já cantado na outra edição.',
      'Período livre: filtre por Data inicial e Data final para analisar qualquer intervalo desejado.',
      'Busca direta por número ou parte do título dentro de cada categoria.',
      'Compartilhamento no WhatsApp: gera relatório geral ou de uma categoria específica pronto para envio.',
    ],
    tip: 'Use esta aba ao planejar o repertório para dar vez a hinos pouco cantados dentro de cada categoria.',
  },
  {
    num: '5',
    name: 'Aprendizado',
    group: 'LOUVORES',
    accent: 'emerald',
    purpose: 'Organiza os hinos novos ou em revisão em quatro etapas claras de evolução.',
    bullets: [
      'Inclusão unificada pela busca de Coletânea 2018, 2027, CIAS ou Avulsos.',
      'Painel de Progresso Geral com contagem por etapa e filtro rápido.',
      'Alteração de etapa com um toque conforme a equipe avança nos ensaios.',
    ],
    tip: 'O resumo da lista de aprendizado é integrado automaticamente na seção de louvores do Relatório Pastoral.',
    diagram: 'aprendizado',
  },
  {
    num: '6',
    name: 'Ranking Hinos',
    group: 'LOUVORES',
    accent: 'emerald',
    purpose: 'Classifica os hinos do mais cantado ao menos cantado por edição ou de forma consolidada.',
    bullets: [
      'Cinco visões independentes: Coletânea 2018, Coletânea 2027, CIAS, Avulsos e Histórico Consolidado (2018 + 2027).',
      'Filtros Todos, Sem Clamor e Clamor dentro de 2018, 2027 e CIAS.',
      'Quadro expansível "Recorrência do Clamor" (em 2027 separa Clamor 1-56 e Corinhos de Clamor 823-827).',
      'No Consolidado, filtre por Presentes em 2018 e 2027, Exclusivos 2018, Exclusivos 2027 ou Todos do Acervo.',
    ],
    tip: 'O filtro "Sem Clamor" facilita observar a variedade real do repertório geral sem o peso dos hinos de abertura.',
  },
  {
    num: '7',
    name: 'Taxa de Repetição',
    group: 'LOUVORES',
    accent: 'emerald',
    purpose: 'Mede a saúde do rodízio mostrando quantas vezes cada hino se repetiu e o intervalo entre execuções.',
    bullets: [
      'Escopo por Coletânea 2018, 2027, CIAS ou Avulsos, com subfiltro Todos, Principais ou Clamor.',
      'Três formas de leitura: vezes cantadas no período, intervalos (< 7, < 15 e < 30 dias) e distribuição mensal.',
      'Busca rápida, ordenação e botão de resumo formatado para WhatsApp.',
    ],
    tip: 'Um hino cantado de 2 a 4 vezes no ano e espaçado por 30 dias ou mais indica um rodízio equilibrado.',
    diagram: 'repeticao',
  },
  {
    num: '8',
    name: 'Coletâneas',
    group: 'LOUVORES',
    accent: 'emerald',
    purpose: 'Consulta completa dos catálogos oficiais e manutenção dos louvores avulsos.',
    bullets: [
      'Navegue entre Todas as Edições, Coletânea 2018, Coletânea 2027, CIAS e Avulsos.',
      'Pesquise por número ou trecho do título em qualquer edição.',
      'Cadastre, edite ou exclua louvores avulsos; ao renomear um avulso, os registros anteriores do histórico podem ser atualizados automaticamente.',
    ],
    tip: 'Mantenha nomes padronizados nos avulsos (evitando grafias duplicadas) para preservar a precisão dos rankings.',
  },
  {
    num: '9',
    name: 'Ranking Obreiros',
    group: 'EQUIPE',
    accent: 'amber',
    purpose: 'Apresenta as atuações de cada irmão no período, separadas por Portão, Louvor, Palavra e Culto Profético.',
    bullets: [
      'Ordenação do maior para o menor total de atuações, exibindo o selo do cargo ao lado do nome.',
      'Os quatro quadros de função são clicáveis e abrem uma gaveta lateral com todas as datas e cultos realizados.',
      'Atuações marcadas como Alpendre aparecem identificadas no detalhe e somam junto ao Portão.',
    ],
    tip: 'Alterne o seletor "Ciclo / Ano dos Dados" no topo para comparar o ano vigente com o acumulado histórico.',
  },
  {
    num: '10',
    name: 'Sugestão Escala',
    group: 'EQUIPE',
    accent: 'amber',
    purpose: 'Apoia a montagem equilibrada da escala semanal destacando quem atuou menos em cada dia.',
    bullets: [
      'Filtre por GERAL, SEGUNDA, TERÇA, QUARTA, QUINTA, SÁBADO, EBD e DOM.',
      'Respeita automaticamente as funções válidas de cada tipo de culto (Quarta apenas Portão; Segunda sem Palavra; Quinta com Dirigente único para Louvor e Palavra; EBD e Quarta sem Culto Profético).',
    ],
    tip: 'Utilize as sugestões como ponto de partida para distribuir oportunidades sem sobrecarregar sempre os mesmos irmãos.',
  },
  {
    num: '11',
    name: 'Gerenciar Obreiros',
    group: 'EQUIPE',
    accent: 'amber',
    purpose: 'Cadastro oficial da equipe, com seleção de cargo e edição completa de nome e função.',
    bullets: [
      'Ao cadastrar um irmão, defina o cargo diretamente no formulário: Pastor, Ungido, Diácono ou Obreiro.',
      'A lista exibe apenas o selo da função escolhida ao lado de cada nome, mantendo a leitura limpa e organizada.',
      'Pelo ícone de lápis é possível editar nome e cargo: ao alterar o nome, todos os cultos (Portão com Alpendre, Louvor, Palavra e Culto Profético), rascunho, rankings, relatórios e notas individuais são atualizados automaticamente e sincronizados na nuvem.',
      'A exclusão exige confirmação e preserva o histórico já registrado dos cultos anteriores.',
    ],
    tip: 'Classificar corretamente cada cargo garante a identificação exata no Ranking, na Origem da Palavra e nas regras do Relatório Pastoral.',
    diagram: 'cargos',
  },
  {
    num: '12',
    name: 'Relatório Pastoral',
    group: 'RELATÓRIOS',
    accent: 'violet',
    purpose: 'Reúne o Relatório Geral e o Relatório Individual por Obreiro para reuniões e acompanhamento privado.',
    bullets: [
      'Dois modos no topo: Relatório Geral (panorama completo) e Individual por Obreiro (documento privado de um irmão por vez).',
      'Períodos prontos (Ano/Histórico, 1º ou 2º Semestre, Mês específico, 30 ou 90 dias) ou intervalo Personalizado.',
      'Blocos personalizáveis no Geral: escolha exatamente quais seções exibir (Geral, Presença e Dons, Louvores, Equipe e Extras), com atalhos Relatório Completo, Resumo Essencial e Limpar, salvos automaticamente.',
      'Cobertura Geral e por Categoria nos Louvores: exibe o percentual total da Coletânea Principal (incluindo Clamor) e da Coletânea CIAS, com o detalhamento por categoria logo abaixo. A visão sem Clamor fica dedicada à Taxa de Repetição. Em Mais Cantados são exibidos os Top 5 de Clamor e Top 5 de CIAS.',
      'Relatório Individual privado: apresenta apenas os registros daquele irmão (sem rankings, comparativos ou nomes dos demais), com quantidade real e percentual por função, dias da semana e livros bíblicos.',
      'Panorama da Igreja e reflexão no Individual: opção para incluir frequência geral e Dons Espirituais (sem a parte de louvores), mensagem final encorajadora e espaço para observação do pastor.',
      'Exportação completa: baixe PDF do Geral ou do Individual, compartilhe no WhatsApp ou gere um pacote ZIP com um PDF separado por obreiro.',
    ],
    tip: 'Use "Resumo Essencial" em reuniões rápidas e o pacote .zip individual para encaminhar cada acompanhamento com privacidade.',
  },
  {
    num: '13',
    name: 'Backup / Nuvem / Manual',
    group: 'SISTEMA',
    accent: 'sky',
    purpose: 'Central de sincronização, cópias de segurança, acesso a este manual e suporte técnico.',
    bullets: [
      'Nuvem e Conta: exibe o e-mail conectado (recomenda-se e-mail próprio compartilhável para a equipe), status da conexão, última sincronia e botão "Forçar Sincronia".',
      'Modo Igreja (Sem Internet): o botão "Garantir Gravação no Celular" confirma a persistência dos cultos e hinos na memória interna.',
      'Exportar e Importar Local: baixe ou restaure um arquivo .json completo com cultos, nome da igreja, obreiros, cargos, coletâneas, aprendizado e lacunas ignoradas.',
      'Manual do Usuário: leia cada capítulo diretamente no aplicativo ou baixe o PDF completo para compartilhamento ou impressão.',
      'Forçar Atualização: limpa apenas o cache visual antigo do navegador sem apagar nenhum registro salvo.',
      'Sobre o App e Contato: traz a versão instalada, o atalho para rever o resumo de novidades da última atualização e os canais diretos de suporte.',
    ],
    tip: 'Mantenha um backup mensal em arquivo .json fora do celular (e-mail, computador ou nuvem) como camada extra de segurança.',
  },
];

export const MANUAL_RULES: ManualRuleRow[] = [
  {
    rule: 'Alpendre',
    accounting: 'Mantém a etiqueta "(Alpendre)" na lista detalhada, mas soma junto ao Portão.',
    reports: 'Conta normalmente como atuação de Portão.',
  },
  {
    rule: 'Quarta-feira (Senhoras)',
    accounting: 'Registra e contabiliza apenas a função Portão.',
    reports: 'Não sugere Louvor nem Palavra neste dia.',
  },
  {
    rule: 'Segunda-feira (Glorificação)',
    accounting: 'Registra e contabiliza Portão, Louvor e Culto Profético.',
    reports: 'Não sugere Palavra neste dia.',
  },
  {
    rule: 'Quinta-feira (Oração)',
    accounting: 'Usa um campo único de Dirigente (gravado em Louvor e Palavra), além de Portão e Culto Profético.',
    reports: 'Sugestão de Escala e Lacunas cobram um único Dirigente, sem alertas falsos.',
  },
  {
    rule: 'Domingo à noite (Palavra)',
    accounting: 'Quando preenchido, contabiliza normalmente para quem ministrou.',
    reports: 'Não sugere para obreiros/diáconos/ungidos (normalmente Pastor).',
  },
  {
    rule: 'EBD (Palavra)',
    accounting: 'Quando preenchido, contabiliza normalmente para quem ministrou.',
    reports: 'Não sugere para obreiros/diáconos/ungidos (Pastor ou satélite).',
  },
  {
    rule: 'Reunião de Culto Profético',
    accounting: 'Sempre 1 irmão cadastrado (sem Visitante/Transmissão). Oculta na EBD e na Quarta.',
    reports: 'Soma no Ranking e Sugestão Escala; fica fora do envio rápido de hinos.',
  },
  {
    rule: 'Dons Espirituais',
    accounting: 'Registro Sim/Não e quantidade, válido para todos os cultos (inclui EBD).',
    reports: 'Integra Histórico, Frequência e Dons e Relatório Pastoral.',
  },
  {
    rule: 'Hinos de Clamor',
    accounting: 'Incluídos na Cobertura Geral e acompanhados à parte em Recorrência do Clamor.',
    reports: 'Ficam fora da Taxa de Repetição do repertório principal.',
  },
  {
    rule: 'Visitantes no Relatório',
    accounting: 'Calculados pela média por culto (e % da média de público).',
    reports: 'Evita distorcer o total com visitantes que retornam várias vezes.',
  },
  {
    rule: 'Virada de Ano (Louvores)',
    accounting: 'Em Novo Culto, conta apenas o ano da data marcada no formulário.',
    reports: 'Dias desde a última vez comparam com a data do culto (não com hoje).',
  },
  {
    rule: 'Edição de Nome do Obreiro',
    accounting: 'Renomear em Gerenciar Obreiros atualiza todos os cultos e rascunhos.',
    reports: 'Preserva "(Alpendre)" no Portão e sincroniza rankings e notas.',
  },
  {
    rule: 'Privacidade por Conta',
    accounting: 'Cada login enxerga somente os próprios dados na nuvem.',
    reports: 'Equipes devem usar um e-mail próprio compartilhado para acesso conjunto.',
  },
];

export const MANUAL_FAQS: ManualFaqItem[] = [
  {
    q: 'Preciso pedir liberação ao desenvolvedor para criar uma conta?',
    a: 'Não. Na tela de login, basta escolher a aba "Criar conta" (com e-mail e senha) ou entrar diretamente com uma conta Google. Recomendamos utilizar um e-mail dedicado para facilitar o compartilhamento entre os gestores do relatório.',
  },
  {
    q: 'Esqueci a senha da conta. Como recuperar?',
    a: 'Na aba "Entrar", toque em "Esqueci minha senha", informe o e-mail cadastrado e abra o link enviado para criar uma nova senha com segurança (verifique também a pasta de spam).',
  },
  {
    q: 'Mais de uma pessoa pode lançar cultos ao mesmo tempo?',
    a: 'Sim. Basta acessar com a mesma conta em cada aparelho e aguardar o indicador "Nuvem Conectada". A mesclagem automática une as alterações feitas em celulares diferentes sem sobrescrever o trabalho do outro.',
  },
  {
    q: 'Usei o app sem internet. Posso perder os dados?',
    a: 'Não. Cada registro é salvo imediatamente na memória do próprio aparelho (LocalStorage e IndexedDB). Assim que houver conexão e login ativo, os dados são enviados à nuvem automaticamente.',
  },
  {
    q: 'O aplicativo abriu desatualizado no meu celular. Como resolver?',
    a: 'Acesse a aba Backup / Nuvem / Manual e clique em "Forçar Atualização". Esse procedimento limpa apenas o cache visual antigo do navegador, mantendo intactos todos os cultos e configurações.',
  },
  {
    q: 'Por que o Relatório Pastoral mostra média de visitantes em vez da soma?',
    a: 'Como visitantes não são identificados individualmente pelo nome, somar todas as presenças repetiria a mesma pessoa quando ela retorna em outros cultos. A média por culto oferece uma leitura muito mais fiel.',
  },
  {
    q: 'Mudei o ano da data em Novo Culto e os louvores apareceram zerados. É normal?',
    a: 'Sim. Ao lançar um culto, a contagem considera somente os louvores cantados no mesmo ano da data marcada, alinhada aos rankings e obreiros. Todos os anos anteriores continuam preservados para consulta.',
  },
  {
    q: 'Se eu corrigir o nome de um obreiro, perco as contagens antigas dele?',
    a: 'Não. Ao editar pelo ícone de lápis em Gerenciar Obreiros, o aplicativo atualiza automaticamente os cultos registrados (Portão com Alpendre, Louvor, Palavra e Culto Profético), rascunho, rankings, relatórios e observações individuais.',
  },
  {
    q: 'Como guardar uma cópia extra fora do celular?',
    a: 'Em Backup / Nuvem / Manual, toque em "Baixar Arquivo" para gerar um arquivo .json completo (incluindo cultos, nome da igreja, obreiros, coletâneas, aprendizado e lacunas ignoradas) e armazene no Google Drive, e-mail ou computador.',
  },
];
