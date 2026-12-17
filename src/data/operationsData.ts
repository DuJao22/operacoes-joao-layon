export type StationStatus = 'operando' | 'em_producao' | 'ajuste' | 'pausada';

export type StationAccent = 'amber' | 'teal';

export interface StationStep {
  id: string;
  titulo: string;
  descricao: string;
  estagioPipeline: PipelineStageId;
}

export interface StationSpec {
  id: string;
  numero: string;
  nome: string;
  nomeCurto: string;
  canalOuPlataforma: string;
  destaqueOperacional: string;
  resumo: string;
  accent: StationAccent;
  statusPadrao: StationStatus;
  proximoPassoPadrao: string;
  passos: StationStep[];
  especificacoes: { label: string; valor: string }[];
}

export type PipelineStageId =
  | 'conteudo'
  | 'post'
  | 'comentario'
  | 'lead'
  | 'checkout'
  | 'venda';

export interface PipelineStage {
  id: PipelineStageId;
  ordem: string;
  nome: string;
  descricao: string;
  frentesRelacionadas: string[];
}

export interface RoutineEvent {
  id: string;
  horario: string;
  titulo: string;
  descricao: string;
  tipo: 'relatorio' | 'janela' | 'monitor';
  accent: StationAccent;
}

export const STATUS_META: Record<
  StationStatus,
  { label: string; corTexto: string; corFundo: string; corBorda: string }
> = {
  operando: {
    label: 'Em operação',
    corTexto: 'text-teal-300',
    corFundo: 'bg-teal-500/15',
    corBorda: 'border-teal-500/40',
  },
  em_producao: {
    label: 'Em produção',
    corTexto: 'text-amber-300',
    corFundo: 'bg-amber-500/15',
    corBorda: 'border-amber-500/40',
  },
  ajuste: {
    label: 'Em ajuste',
    corTexto: 'text-orange-300',
    corFundo: 'bg-orange-500/15',
    corBorda: 'border-orange-500/40',
  },
  pausada: {
    label: 'Pausada',
    corTexto: 'text-slate-300',
    corFundo: 'bg-slate-700/30',
    corBorda: 'border-slate-600/50',
  },
};

export const PIPELINE_GERAL: PipelineStage[] = [
  {
    id: 'conteudo',
    ordem: '01',
    nome: 'Conteúdo',
    descricao:
      'Criação e montagem das peças por frente: vídeos técnicos, POV, mini novelas, fatos, Shorts e chamadas interativas.',
    frentesRelacionadas: [
      'Micro SaaS 24h',
      'Achadinhos',
      'Novelinhas Flix',
      'Já Ouviu Essa?',
      'Fábrica Impossível',
      'Contagem Pixel',
    ],
  },
  {
    id: 'post',
    ordem: '02',
    nome: 'Post',
    descricao:
      'Distribuição nos canais dentro das janelas operacionais das 9h, 15h e 20h com formato nativo.',
    frentesRelacionadas: [
      'Micro SaaS 24h',
      'Achadinhos',
      'Novelinhas Flix',
      'Já Ouviu Essa?',
      'Fábrica Impossível',
      'Contagem Pixel',
    ],
  },
  {
    id: 'comentario',
    ordem: '03',
    nome: 'Comentário',
    descricao:
      'Gatilho de interação nos comentários: palavra-chave SAAS no @layon.dev ou nome + profissão na Contagem Pixel.',
    frentesRelacionadas: ['Micro SaaS 24h', 'Contagem Pixel'],
  },
  {
    id: 'lead',
    ordem: '04',
    nome: 'Lead',
    descricao:
      'Captura e condução do interessado pelo Direct, site de links de afiliados ou fila de moradores no backend Python.',
    frentesRelacionadas: ['Micro SaaS 24h', 'Achadinhos', 'Contagem Pixel'],
  },
  {
    id: 'checkout',
    ordem: '05',
    nome: 'Checkout',
    descricao:
      'Direcionamento para a etapa de pagamento: checkout Kiwify (formação R$ 39,90) ou página do produto afiliado.',
    frentesRelacionadas: ['Micro SaaS 24h', 'Achadinhos'],
  },
  {
    id: 'venda',
    ordem: '06',
    nome: 'Venda',
    descricao:
      'Conversão concluída com liberação da formação ou registro de comissão Shopee e Mercado Livre.',
    frentesRelacionadas: ['Micro SaaS 24h', 'Achadinhos'],
  },
];

export const ROTINA_OPERACIONAL: RoutineEvent[] = [
  {
    id: 'relatorio-0844',
    horario: '08:44',
    titulo: 'Relatório diário',
    descricao:
      'Fechamento e resumo matinal da operação antes da primeira janela de publicação.',
    tipo: 'relatorio',
    accent: 'amber',
  },
  {
    id: 'janela-0900',
    horario: '09:00',
    titulo: 'Bloco manhã',
    descricao:
      'Primeira janela de postagens do dia para manter constância nos canais e filas.',
    tipo: 'janela',
    accent: 'teal',
  },
  {
    id: 'janela-1500',
    horario: '15:00',
    titulo: 'Bloco tarde',
    descricao:
      'Segunda janela de distribuição, acompanhamento de comentários, Direct e links.',
    tipo: 'janela',
    accent: 'teal',
  },
  {
    id: 'janela-2000',
    horario: '20:00',
    titulo: 'Bloco noite',
    descricao:
      'Terceira janela diária de publicação com foco em pico de audiência noturna.',
    tipo: 'janela',
    accent: 'teal',
  },
  {
    id: 'monitores-10m',
    horario: '10 min',
    titulo: 'Monitores recorrentes',
    descricao:
      'Verificação automática a cada 10 minutos para checar fluxos, comentários e estabilidade.',
    tipo: 'monitor',
    accent: 'amber',
  },
];

export const ESTACOES_OPERACIONAIS: StationSpec[] = [
  {
    id: 'micro-saas',
    numero: '01',
    nome: 'Micro SaaS 24 Horas',
    nomeCurto: 'Micro SaaS 24h',
    canalOuPlataforma: '@layon.dev',
    destaqueOperacional: 'Formação R$ 39,90 · Kiwify',
    resumo:
      'Frente principal de produto digital no perfil @layon.dev. Converte audiência interessada em construir Micro SaaS através de comentário com palavra-chave e funil no Direct até a Kiwify.',
    accent: 'amber',
    statusPadrao: 'operando',
    proximoPassoPadrao:
      'Publicar próximo conteúdo com CTA para comentário "SAAS" e conferir fluxo Direct → Kiwify.',
    especificacoes: [
      { label: 'Perfil', valor: '@layon.dev' },
      { label: 'Oferta', valor: 'Formação R$ 39,90' },
      { label: 'Gatilho', valor: 'Comentário SAAS' },
      { label: 'Plataforma', valor: 'Checkout Kiwify' },
    ],
    passos: [
      {
        id: 'ms-1',
        titulo: 'Conteúdo',
        descricao:
          'Publicar demonstração prática de Micro SaaS no @layon.dev com dor clara e prova visual.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'ms-2',
        titulo: 'Comentário SAAS',
        descricao:
          'Instruir o espectador a comentar a palavra-chave SAAS para receber os detalhes.',
        estagioPipeline: 'comentario',
      },
      {
        id: 'ms-3',
        titulo: 'Direct',
        descricao:
          'Enviar mensagem direta com contexto da formação e link direto para o checkout.',
        estagioPipeline: 'lead',
      },
      {
        id: 'ms-4',
        titulo: 'Checkout Kiwify',
        descricao:
          'Lead acessa a página da formação Micro SaaS 24 Horas no valor de R$ 39,90.',
        estagioPipeline: 'checkout',
      },
      {
        id: 'ms-5',
        titulo: 'Venda',
        descricao:
          'Pagamento aprovado na Kiwify com entrega imediata da formação.',
        estagioPipeline: 'venda',
      },
    ],
  },
  {
    id: 'achadinhos',
    numero: '02',
    nome: 'Achadinhos',
    nomeCurto: 'Achadinhos',
    canalOuPlataforma: 'Shopee e Mercado Livre',
    destaqueOperacional: 'Reel + Story POV · Site de links',
    resumo:
      'Operação de afiliados para produtos da Shopee e Mercado Livre utilizando formato Reel + Story POV e direcionamento centralizado para o site de links.',
    accent: 'teal',
    statusPadrao: 'operando',
    proximoPassoPadrao:
      'Cadastrar novos itens no site de links e gravar sequência Reel + Story POV.',
    especificacoes: [
      { label: 'Programas', valor: 'Shopee e Mercado Livre' },
      { label: 'Formatos', valor: 'Reel + Story POV' },
      { label: 'Destino', valor: 'Site de links' },
      { label: 'Modelo', valor: 'Afiliados' },
    ],
    passos: [
      {
        id: 'ac-1',
        titulo: 'Curadoria de produtos',
        descricao:
          'Selecionar achados de alto apelo visual na Shopee e no Mercado Livre.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'ac-2',
        titulo: 'Reel + Story POV',
        descricao:
          'Produzir vídeo em primeira pessoa destacando uso real e benefício imediato.',
        estagioPipeline: 'post',
      },
      {
        id: 'ac-3',
        titulo: 'Site de links',
        descricao:
          'Disponibilizar o link rastreado organizado no site de links da operação.',
        estagioPipeline: 'lead',
      },
      {
        id: 'ac-4',
        titulo: 'Checkout na loja',
        descricao:
          'Usuário segue do site de links para o carrinho na Shopee ou Mercado Livre.',
        estagioPipeline: 'checkout',
      },
      {
        id: 'ac-5',
        titulo: 'Comissão confirmada',
        descricao:
          'Pedido concluído gera comissão de afiliado na plataforma correspondente.',
        estagioPipeline: 'venda',
      },
    ],
  },
  {
    id: 'novelinhas-flix',
    numero: '03',
    nome: 'Novelinhas Flix',
    nomeCurto: 'Novelinhas Flix',
    canalOuPlataforma: 'Mini novelas diárias',
    destaqueOperacional: 'Episódios diários seriados',
    resumo:
      'Canal de entretenimento serializado com mini novelas diárias curtas, estruturadas para manter retenção episódio após episódio.',
    accent: 'amber',
    statusPadrao: 'em_producao',
    proximoPassoPadrao:
      'Finalizar roteiro e sequência visual do próximo episódio diário com gancho final.',
    especificacoes: [
      { label: 'Formato', valor: 'Mini novelas diárias' },
      { label: 'Estrutura', valor: 'Episódios contínuos' },
      { label: 'Foco', valor: 'Retenção de audiência' },
    ],
    passos: [
      {
        id: 'nf-1',
        titulo: 'Arco e roteiro',
        descricao:
          'Escrever capítulo curto com virada dramática e gancho para o dia seguinte.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'nf-2',
        titulo: 'Montagem das cenas',
        descricao:
          'Gerar quadros visuais, diálogos e legendas em formato vertical.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'nf-3',
        titulo: 'Publicação diária',
        descricao:
          'Postar episódio na janela programada mantendo continuidade da série.',
        estagioPipeline: 'post',
      },
      {
        id: 'nf-4',
        titulo: 'Engajamento nos comentários',
        descricao:
          'Estimular palpites e pedidos pelo próximo capítulo nos comentários.',
        estagioPipeline: 'comentario',
      },
    ],
  },
  {
    id: 'ja-ouviu-essa',
    numero: '04',
    nome: 'Já Ouviu Essa?',
    nomeCurto: 'Já Ouviu Essa?',
    canalOuPlataforma: 'Fatos curiosos',
    destaqueOperacional: '3 vídeos/dia',
    resumo:
      'Canal focado em fatos curiosos e histórias rápidas com ritmo constante de 3 vídeos por dia distribuídos nas janelas da rotina.',
    accent: 'teal',
    statusPadrao: 'operando',
    proximoPassoPadrao:
      'Separar 3 pautas de fatos curiosos e revisar edição para as janelas 9h, 15h e 20h.',
    especificacoes: [
      { label: 'Tema', valor: 'Fatos curiosos' },
      { label: 'Cadência', valor: '3 vídeos/dia' },
      { label: 'Janelas', valor: '9h · 15h · 20h' },
    ],
    passos: [
      {
        id: 'jo-1',
        titulo: 'Seleção de 3 fatos',
        descricao:
          'Escolher curiosidades com abertura forte capaz de prender atenção imediata.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'jo-2',
        titulo: 'Roteiro e narração',
        descricao:
          'Escrever texto direto e gerar narração com ritmo ágil e pausas limpas.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'jo-3',
        titulo: 'Edição vertical',
        descricao:
          'Sincronizar imagens de apoio, trilha e legendas de alto contraste.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'jo-4',
        titulo: 'Postagem 3x ao dia',
        descricao:
          'Publicar os 3 vídeos nas janelas operacionais de 9h, 15h e 20h.',
        estagioPipeline: 'post',
      },
    ],
  },
  {
    id: 'fabrica-impossivel',
    numero: '05',
    nome: 'Fábrica Impossível',
    nomeCurto: 'Fábrica Impossível',
    canalOuPlataforma: 'Shorts satisfatórios',
    destaqueOperacional: '3/dia · Loop visual',
    resumo:
      'Linha de produção de Shorts satisfatórios com processos mecânicos e visuais hipnóticos, operando em cadência de 3 envios por dia.',
    accent: 'amber',
    statusPadrao: 'operando',
    proximoPassoPadrao:
      'Validar fila dos 3 Shorts satisfatórios do dia com corte em loop contínuo.',
    especificacoes: [
      { label: 'Formato', valor: 'Shorts satisfatórios' },
      { label: 'Cadência', valor: '3/dia' },
      { label: 'Janelas', valor: '9h · 15h · 20h' },
    ],
    passos: [
      {
        id: 'fi-1',
        titulo: 'Conceito mecânico',
        descricao:
          'Definir cena satisfatória de encaixe, prensagem, corte ou movimento contínuo.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'fi-2',
        titulo: 'Render e som tátil',
        descricao:
          'Gerar clipe com iluminação limpa e efeitos sonoros sincronizados.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'fi-3',
        titulo: 'Ajuste de loop',
        descricao:
          'Cortar início e fim para transição contínua sem quebra visual.',
        estagioPipeline: 'conteudo',
      },
      {
        id: 'fi-4',
        titulo: 'Entrega 3/dia',
        descricao:
          'Publicar os 3 Shorts diários conforme cronograma de 9h, 15h e 20h.',
        estagioPipeline: 'post',
      },
    ],
  },
  {
    id: 'contagem-pixel',
    numero: '06',
    nome: 'Contagem Pixel',
    nomeCurto: 'Contagem Pixel',
    canalOuPlataforma: 'Cidade pixel participativa',
    destaqueOperacional: 'Backend Python · Eleição aos 20 moradores',
    resumo:
      'Cidade em pixel art construída com a audiência. Cada comentário com nome + profissão adiciona um morador via backend Python; ao completar 20 moradores, ocorre eleição para vereador.',
    accent: 'teal',
    statusPadrao: 'em_producao',
    proximoPassoPadrao:
      'Conferir parser de comentários (nome + profissão) no backend Python e gatilho dos 20 moradores.',
    especificacoes: [
      { label: 'Formato', valor: 'Cidade pixel participativa' },
      { label: 'Entrada', valor: 'Comentário nome + profissão' },
      { label: 'Regra', valor: 'Eleição vereador aos 20 moradores' },
      { label: 'Motor', valor: 'Backend Python' },
    ],
    passos: [
      {
        id: 'cp-1',
        titulo: 'Post de convocação',
        descricao:
          'Publicar atualização da cidade convidando o público a comentar nome + profissão.',
        estagioPipeline: 'post',
      },
      {
        id: 'cp-2',
        titulo: 'Comentário nome + profissão',
        descricao:
          'Espectadores enviam seu personagem desejado nos comentários da publicação.',
        estagioPipeline: 'comentario',
      },
      {
        id: 'cp-3',
        titulo: 'Processamento backend Python',
        descricao:
          'Serviço em Python lê comentários válidos, registra o morador e atualiza o estado.',
        estagioPipeline: 'lead',
      },
      {
        id: 'cp-4',
        titulo: 'Eleição aos 20 moradores',
        descricao:
          'Quando a cidade atinge 20 moradores registrados, o sistema inicia eleição para vereador.',
        estagioPipeline: 'conteudo',
      },
    ],
  },
];
