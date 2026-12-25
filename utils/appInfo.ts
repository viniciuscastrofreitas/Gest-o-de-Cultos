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

export const APP_VERSION = '2.2.0';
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
 * Ao lançar uma nova versão, atualize APP_VERSION acima e adicione um item aqui.
 */
export const CHANGELOG_RELEASES: ChangelogRelease[] = [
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
