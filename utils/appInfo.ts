export interface ReleaseNoteItem {
  title: string;
  description: string;
  icon: string;
  badge?: string;
}

export interface ChangelogRelease {
  version: string;
  date: string;
  headline: string;
  items: ReleaseNoteItem[];
}

export const APP_VERSION = '2.9.1';
export const APP_LAST_SEEN_KEY = 'gestao_culto_last_seen_version';

export const DEVELOPER_INFO = {
  name: 'Vinicius de Castro Freitas',
  email: 'viniciuscastrofreitas@gmail.com',
  phoneRaw: '+5527992723003',
  phoneDisplay: '+55 (27) 99272-3003',
  whatsappUrl: 'https://wa.me/5527992723003',
};

/**
 * Histórico de atualizações (a mais recente sempre no topo).
 * CHECKLIST OBRIGATÓRIO AO CONCLUIR QUALQUER MELHORIA PARA OS USUÁRIOS:
 * 1. Atualize APP_VERSION acima (ex.: 2.6.0 -> 2.6.1 ou 2.7.0).
 * 2. Adicione o novo bloco no topo de CHANGELOG_RELEASES (alimenta os cards de
 *    "Novidades" exibidos dentro do aplicativo após atualizar).
 * 3. Integre a mudança de forma contínua diretamente no capítulo/aba correspondente
 *    de utils/userManualPdfGenerator.ts (sem criar seção de novidades no fim do PDF).
 */
export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '2.9.1',
    date: 'Dezembro/2026',
    headline: 'Guia Visual de Instalação para iPhone/iPad e Botão Copiar Link',
    items: [
      {
        icon: 'install_mobile',
        title: 'Passo a Passo Ilustrado no Botão Instalar App',
        badge: 'Melhorado',
        description:
          'No iPhone e iPad, tocar em "Instalar App" agora abre um mini-guia visual mostrando o botão Compartilhar, a linha "+ Adicionar à Tela de Início" destacada, o aviso para conferir o endereço correto do app e a dica de "Editar Ações" caso a opção esteja oculta.',
      },
      {
        icon: 'content_copy',
        title: 'Botão Copiar Link em Um Toque',
        badge: 'Novo',
        description:
          'Adicionamos o botão "Copiar link do app" no guia de instalação (inclusive no aviso do WhatsApp/Instagram) para facilitar abrir o aplicativo diretamente no Safari ou Chrome.',
      },
    ],
  },
  {
    version: '2.9.0',
    date: 'Dezembro/2026',
    headline: 'Manual Interativo Dentro do App e Sem Nome de Igreja',
    items: [
      {
        icon: 'auto_stories',
        title: 'Leia o Manual Clicando nos Módulos',
        badge: 'Novo',
        description:
          'Na aba Backup / Nuvem / Manual, os 7 capítulos do manual agora são botões clicáveis que abrem a leitura diretamente no aplicativo — com atalhos no topo, mapa clicável das 13 abas (Capítulo 04 → 05), accordions e perguntas frequentes. O botão para baixar tudo em PDF continua disponível.',
      },
      {
        icon: 'edit_note',
        title: 'Manual Focado no Aplicativo',
        badge: 'Atualizado',
        description:
          'Removemos o nome da igreja da capa, do cabeçalho das páginas, do encerramento e dos textos do manual (tanto na leitura no app quanto no PDF), mantendo o conteúdo genérico e focado apenas no uso do Gestão de Culto.',
      },
    ],
  },
  {
    version: '2.8.2',
    date: 'Dezembro/2026',
    headline: 'Instruções de Instalação Atualizadas e Ícone "Gestão de Culto"',
    items: [
      {
        icon: 'install_mobile',
        title: 'Passo a Passo Correto para Cada Aparelho',
        badge: 'Atualizado',
        description:
          'O guia de instalação no app e no Manual em PDF agora traz instruções separadas e atuais para Android (Chrome, Samsung Internet e Edge), iPhone/iPad (Safari, Chrome e Edge, incluindo iPadOS) e Computador (Chrome, Edge e Safari), com alerta para abrir fora do WhatsApp/Instagram.',
      },
      {
        icon: 'apps',
        title: 'Nome "Gestão de Culto" e Cor Oficial no Ícone',
        badge: 'Melhorado',
        description:
          'O aplicativo instalado agora aparece como "Gestão de Culto" na tela inicial (em vez de "Relatório") e usa a cor oficial #213d44 na barra e na abertura.',
      },
    ],
  },
  {
    version: '2.8.1',
    date: 'Dezembro/2026',
    headline: 'Salvar Relatório com Qualquer Campo Preenchido',
    items: [
      {
        icon: 'save',
        title: 'Salvamento Liberado Mesmo Sem Louvores',
        badge: 'Melhorado',
        description:
          'Em Novo Culto, agora é possível salvar o relatório assim que qualquer campo estiver preenchido (louvor, escala, Culto Profético, texto bíblico, dons espirituais ou frequência) — sem exigir que haja hinos lançados.',
      },
    ],
  },
  {
    version: '2.8.0',
    date: 'Dezembro/2026',
    headline: 'Backup Completo, Sincronização de Lacunas e Regras Alinhadas',
    items: [
      {
        icon: 'backup',
        title: 'Backup JSON Completo e Lacunas na Nuvem',
        badge: 'Novo',
        description:
          'O arquivo de backup (.json) agora salva e restaura também o nome da igreja, a lista de obreiros e as lacunas ignoradas — que agora também sincronizam automaticamente entre aparelhos conectados à mesma conta.',
      },
      {
        icon: 'fact_check',
        title: 'Quinta-feira, Quarta-feira e EBD Totalmente Alinhados',
        badge: 'Corrigido',
        description:
          'A Quinta-feira (Oração) passa a seguir o campo único de Dirigente (Louvor / Palavra) também em Sugestão de Escala e Lacunas de Dados, sem alertas falsos. O Culto Profético e os dados da EBD também ficaram padronizados em todos os relatórios e cartões.',
      },
      {
        icon: 'date_range',
        title: 'Virada de Ano e Filtro Personalizado Mais Precisos',
        badge: 'Corrigido',
        description:
          'As Lacunas de Dados iniciam o ano vigente de forma limpa (sem olhar para 31/12 em 1º de janeiro) e o filtro personalizado do Relatório Pastoral preserva suas datas escolhidas ao alternar atalhos.',
      },
      {
        icon: 'forum',
        title: 'Janelas de Confirmação Integradas ao Visual',
        badge: 'Melhorado',
        description:
          'As confirmações e avisos de Backup, Aprendizado e Coletâneas agora usam caixas próprias do aplicativo no padrão visual oficial, substituindo os alertas antigos do navegador.',
      },
    ],
  },
  {
    version: '2.7.4',
    date: 'Dezembro/2026',
    headline: 'Culto Profético Oculto na Quarta-feira',
    items: [
      {
        icon: 'event_busy',
        title: 'Quarta-feira (Senhoras) Apenas com Portão',
        badge: 'Corrigido',
        description:
          'O campo Reunião de Culto Profético agora fica oculto e é desconsiderado na Quarta-feira (Culto das Senhoras) — em Novo Culto, Histórico, Ranking de Obreiros, Sugestão de Escala, Relatório Pastoral e no Manual em PDF.',
      },
    ],
  },
  {
    version: '2.7.3',
    date: 'Dezembro/2026',
    headline: 'Manual do Usuário Totalmente Reformulado',
    items: [
      {
        icon: 'menu_book',
        title: 'Leitura Contínua em 7 Capítulos',
        badge: 'Atualizado',
        description:
          'O Manual do Usuário em PDF foi reescrito do início ao fim para integrar todos os recursos atuais no próprio texto (incluindo conta na nuvem, login Google e recomendação de e-mail da igreja), sem blocos de novidades soltos ao final.',
      },
    ],
  },
  {
    version: '2.7.2',
    date: 'Dezembro/2026',
    headline: 'Dica de E-mail Próprio da Igreja no Acesso',
    items: [
      {
        icon: 'tips_and_updates',
        title: 'Orientação para Conta Compartilhada da Igreja',
        badge: 'Melhorado',
        description:
          'A tela de login e cadastro agora recomenda o uso de um e-mail próprio da igreja para facilitar o compartilhamento entre os gestores do relatório e manter todo o histórico reunido em uma única conta.',
      },
    ],
  },
  {
    version: '2.7.1',
    date: 'Dezembro/2026',
    headline: 'Acesso Rápido com Conta Google',
    items: [
      {
        icon: 'login',
        title: 'Entrar e Cadastrar com Google',
        badge: 'Novo',
        description:
          'Agora você pode entrar ou criar sua conta em um toque usando sua conta Google diretamente na janela de Login Nuvem — além da opção tradicional com e-mail e senha.',
      },
    ],
  },
  {
    version: '2.7.0',
    date: 'Dezembro/2026',
    headline: 'Cadastro Próprio e Recuperação de Senha',
    items: [
      {
        icon: 'person_add',
        title: 'Crie Sua Própria Conta na Nuvem',
        badge: 'Novo',
        description:
          'Na tela de login, agora existe a aba "Criar conta": qualquer pessoa pode criar seu próprio acesso com e-mail e senha sem depender de liberação manual. Cada conta mantém seus cultos salvos de forma privada.',
      },
      {
        icon: 'lock_reset',
        title: 'Recuperação de Senha e Visualizar Senha',
        badge: 'Novo',
        description:
          'Adicionamos a opção "Esqueci minha senha" com envio de link por e-mail para cadastrar uma nova senha, além do ícone de olho para conferir a senha digitada.',
      },
    ],
  },
  {
    version: '2.6.0',
    date: 'Dezembro/2026',
    headline: 'Texto Bíblico em 3 Campos e Cobertura por Categoria',
    items: [
      {
        icon: 'menu_book',
        title: 'Novo Campo de Texto Bíblico (Livro, Cap. e Versículo)',
        badge: 'Novo',
        description:
          'Em Novo Culto, o campo de texto bíblico agora tem 3 caixas: Livro com busca inteligente dos 66 livros (sigla ou nome, pulando o cursor para o capítulo), Cap. numérico e Versículo(s) com "-" para intervalo (6-10) e "," para separados (6, 10). Também conta com prévia pronta e atalho Texto livre.',
      },
      {
        icon: 'pie_chart',
        title: 'Cobertura Geral e por Categoria no Relatório',
        badge: 'Melhorado',
        description:
          'No Relatório Pastoral (tela, PDF e WhatsApp), a Cobertura no Período agora mostra a porcentagem total da Coletânea Principal (Clamor e demais) e da Coletânea CIAS, com o detalhamento por categoria logo abaixo. A separação sem Clamor fica apenas na Taxa de Repetição.',
      },
      {
        icon: 'sync',
        title: 'Correção ao Renomear Obreiros na Nuvem',
        badge: 'Corrigido',
        description:
          'Corrigimos a sincronização para que, ao alterar o nome ou o cargo de um obreiro, o nome antigo não volte mais como um segundo integrante após sincronizar entre aparelhos.',
      },
    ],
  },
  {
    version: '2.5.0',
    date: 'Dezembro/2026',
    headline: 'Edição Completa de Obreiros e Lista Mais Limpa',
    items: [
      {
        icon: 'edit',
        title: 'Editar Nome e Cargo de Qualquer Obreiro',
        badge: 'Novo',
        description:
          'Toque no lápis ao lado do irmão em Gerenciar Obreiros para alterar o nome e o cargo. Todos os cultos registrados (Portão, Louvor, Palavra e Culto Profético), rankings e relatórios são atualizados automaticamente.',
      },
      {
        icon: 'badge',
        title: 'Exibição Limpa Apenas do Cargo Escolhido',
        badge: 'Melhorado',
        description:
          'A lista não mostra mais todas as caixas de seleção de cargo em cada linha — apenas o selo da função escolhida. O cargo é definido ao cadastrar ou editar.',
      },
    ],
  },
  {
    version: '2.4.2',
    date: 'Dezembro/2026',
    headline: 'Contagem por Ano e Cálculo pela Data do Culto',
    items: [
      {
        icon: 'calendar_today',
        title: 'Histórico do Novo Relatório Separado por Ano',
        badge: 'Atualizado',
        description:
          'Ao montar um culto, o app agora considera apenas os louvores cantados no mesmo ano da data escolhida — começando zerado na virada de ano, igual aos rankings e obreiros. Os anos anteriores continuam salvos para consulta.',
      },
      {
        icon: 'schedule',
        title: 'Dias Calculados pela Data do Formulário',
        badge: 'Corrigido',
        description:
          'O aviso de quantos dias faz desde a última vez agora compara com a data do culto marcada no formulário (e não mais com a data de hoje do aparelho).',
      },
    ],
  },
  {
    version: '2.4.1',
    date: 'Dezembro/2026',
    headline: 'Filtros Diretos e Lista de Louvores Mais Clara',
    items: [
      {
        icon: 'tune',
        title: 'Filtros Sempre Visíveis Acima da Busca',
        badge: 'Melhorado',
        description:
          'Os botões Todos, Coletânea 2018, Coletânea 2027, CIAS e Avulsos agora ficam direto acima do campo de busca para trocar em um toque, com o seletor de categoria logo abaixo.',
      },
      {
        icon: 'format_list_numbered',
        title: 'Numeração em Todos os Itens e Leitura Confortável',
        badge: 'Melhorado',
        description:
          'A lista inteira aparece sem caixinha travada, com cartões mais confortáveis, numeração sequencial (#1, #2, #3...) inclusive nos nomes completos dos grupos e reorganização por arrastar.',
      },
    ],
  },
  {
    version: '2.4.0',
    date: 'Dezembro/2026',
    headline: 'Relatório Individual por Obreiro',
    items: [
      {
        icon: 'person_outline',
        title: 'Análise Privada Obreiro por Obreiro',
        badge: 'Novo',
        description:
          'No Relatório Pastoral, alterne entre Relatório Geral da Igreja e Individual por Obreiro. Cada documento mostra apenas os dados daquele obreiro — sem rankings, comparativos ou nomes dos demais.',
      },
      {
        icon: 'percent',
        title: 'Números Reais com Porcentagens',
        badge: 'Novo',
        description:
          'Cultos servidos, distribuição entre Portão, Louvor, Palavra e Culto Profético, dias da semana e livros bíblicos mais lidos agora exibem quantidade real e porcentagem lado a lado.',
      },
      {
        icon: 'groups',
        title: 'Panorama de Frequência da Igreja',
        badge: 'Novo',
        description:
          'Opção para incluir a parte inicial do relatório pastoral (média de presença, membros, visitantes, evolução mensal e dons espirituais), mantendo o foco na visão geral sem a parte de louvores.',
      },
      {
        icon: 'folder_zip',
        title: 'Reflexão Final e Envio em Lote (.zip)',
        badge: 'Novo',
        description:
          'Cada relatório traz uma análise final respeitosa e encorajadora (com espaço opcional para mensagem do pastor). Baixe o PDF individual, compartilhe no WhatsApp ou gere um pacote ZIP com um PDF separado por obreiro.',
      },
    ],
  },
  {
    version: '2.3.0',
    date: 'Dezembro/2026',
    headline: 'Nova Identidade Visual Oficial no App e nos PDFs',
    items: [
      {
        icon: 'palette',
        title: 'Paleta Institucional (Visual Misto)',
        badge: 'Novo',
        description:
          'O aplicativo agora adota os tons petróleo da textura do mapa-múndi (#213d44, #294e56 e #2c525b) como cor principal, marfim claro (#f8f7f3 e #f5f5f5) nos cartões de leitura e detalhes sutis em carmesim (#b41926).',
      },
      {
        icon: 'verified',
        title: 'Logotipo Oficial Transparente e Textura de Mapa',
        badge: 'Novo',
        description:
          'O menu lateral, o cabeçalho, a tela inicial e os banners principais agora exibem a nova logo em alta resolução com fundo transparente e proporção ideal sobre a textura de mapa-múndi.',
      },
      {
        icon: 'picture_as_pdf',
        title: 'Relatório Pastoral e Manual em PDF Atualizados',
        badge: 'Atualizado',
        description:
          'Os dois PDFs ganharam capas e cabeçalhos com a nova identidade visual, selo oficial da igreja e divisórias em carmesim — prontos para apresentar ou imprimir.',
      },
    ],
  },
  {
    version: '2.2.0',
    date: 'Dezembro/2026',
    headline: 'Aba Frequência e Dons e Relatório Pastoral Personalizável',
    items: [
      {
        icon: 'auto_awesome',
        title: 'Sub-aba Dons Espirituais em Frequência e Dons',
        badge: 'Novo',
        description:
          'A aba Frequência passou a se chamar Frequência e Dons e ganhou uma sub-aba exclusiva para Dons Espirituais, com totais, médias, divisão por dia de culto, evolução mensal e lista de cultos com dons.',
      },
      {
        icon: 'table_view',
        title: 'Colunas de Dons no Excel',
        badge: 'Novo',
        description:
          'O modelo, a exportação e a importação inteligente de planilhas Excel (.xlsx) agora suportam Dons Espirituais. Se as colunas vierem em branco, os dados já salvos no app são preservados.',
      },
      {
        icon: 'tune',
        title: 'Controle Fino no Relatório Pastoral',
        badge: 'Novo',
        description:
          'Escolha exatamente quais blocos aparecem no relatório (prévia, WhatsApp e PDF), agrupados por tema e com atalhos rápidos: Relatório Completo, Resumo Essencial e Limpar. Suas escolhas ficam salvas automaticamente.',
      },
      {
        icon: 'record_voice_over',
        title: 'Culto Profético e Separação de Blocos',
        badge: 'Atualizado',
        description:
          'Ative ou oculte o Culto Profético nos quadros de equipe, além de blocos separados para EBD, Visitantes, Louvores Mais Cantados, Repetição, Evolução Mensal de Dons e Assinaturas.',
      },
    ],
  },
  {
    version: '2.1.0',
    date: 'Dezembro/2026',
    headline: 'Culto Profético, Dons Espirituais e Manual em PDF',
    items: [
      {
        icon: 'record_voice_over',
        title: 'Reunião de Culto Profético',
        badge: 'Novo',
        description:
          'Agora você pode informar quem realizou a reunião de culto profético logo abaixo da data (exceto na EBD). O registro entra no Histórico, Ranking de Obreiros, Sugestão de Escala e Relatório Pastoral — sem sair no compartilhamento rápido de louvores.',
      },
      {
        icon: 'auto_awesome',
        title: 'Dons Espirituais nos Cultos',
        badge: 'Novo',
        description:
          'Logo antes da Frequência, um campo simples permite registrar se houve dons espirituais no culto e a quantidade. Os números entram nos relatórios e no Relatório Pastoral.',
      },
      {
        icon: 'menu_book',
        title: 'Manual do Usuário em PDF',
        badge: 'Atualizado',
        description:
          'Disponível em Backup / Nuvem / Manual, com passo a passo ilustrado de todas as 13 abas, instalação, regras da igreja e contato de suporte.',
      },
      {
        icon: 'notifications_active',
        title: 'Resumo de Novidades',
        badge: 'Novo',
        description:
          'Sempre que o aplicativo receber uma atualização, este resumo aparece apenas na primeira abertura após atualizar (e pode ser revisto em Backup / Nuvem / Manual).',
      },
    ],
  },
];

export const getLatestRelease = (): ChangelogRelease => CHANGELOG_RELEASES[0];

/**
 * Retorna todas as versões lançadas desde a última versão vista pelo usuário.
 * Se nunca viu nenhuma ou se a versão não estiver mais na lista, retorna o histórico completo.
 */
export const getReleasesSince = (lastSeenVersion: string | null): ChangelogRelease[] => {
  if (!lastSeenVersion) return CHANGELOG_RELEASES;
  const idx = CHANGELOG_RELEASES.findIndex((r) => r.version === lastSeenVersion);
  if (idx === -1) return CHANGELOG_RELEASES;
  if (idx === 0) return [CHANGELOG_RELEASES[0]];
  return CHANGELOG_RELEASES.slice(0, idx);
};
