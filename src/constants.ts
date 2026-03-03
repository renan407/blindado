import { LoveLanguage, QuizQuestion, DailyTask, ConnectionQuizQuestion } from "./types";
import { CloudLightning, Sun, Sparkles, MessageSquare, Heart, ShieldAlert, Users } from 'lucide-react';

export const LOVE_LANGUAGES_INFO = {
  [LoveLanguage.WORDS_OF_AFFIRMATION]: {
    title: "Palavras de Afirmação",
    description: "Elogios, palavras de incentivo, bilhetes carinhosos. Para você, ouvir 'eu te amo' e os motivos por trás disso é o que mais enche seu tanque emocional.",
    tips: ["Elogie algo que seu parceiro fez hoje.", "Envie uma mensagem carinhosa inesperada.", "Diga 'eu te amo' e explique o porquê."],
  },
  [LoveLanguage.ACTS_OF_SERVICE]: {
    title: "Atos de Serviço",
    description: "Ações concretas para ajudar ou aliviar o parceiro (cozinhar, consertar algo, tarefas domésticas). Para você, 'ações falam mais que palavras'.",
    tips: ["Assuma uma tarefa doméstica pesada.", "Resolva um problema burocrático ou técnico.", "Prepare o café da manhã ou uma refeição surpresa.", "Cuide de algo que o parceiro(a) está adiando por estresse."],
  },
  [LoveLanguage.RECEIVING_GIFTS]: {
    title: "Presentes",
    description: "Gestos físicos que demonstram que a pessoa foi lembrada. Não é sobre o valor financeiro, mas sobre o pensamento e o esforço de presentear.",
    tips: ["Traga um pequeno agrado do caminho para casa.", "Faça algo artesanal.", "Dê uma flor ou um doce favorito."],
  },
  [LoveLanguage.QUALITY_TIME]: {
    title: "Tempo de Qualidade",
    description: "Atenção total, conversas ativas, atividades juntos sem distrações. O que importa é a presença plena e o compartilhamento de momentos.",
    tips: ["Tenha 15 minutos de conversa sem celular.", "Façam uma caminhada juntos.", "Planeje um encontro noturno."],
  },
  [LoveLanguage.PHYSICAL_TOUCH]: {
    title: "Toque Físico",
    description: "Abraços, beijos, andar de mãos dadas, contato físico. O toque é sua principal forma de conexão e segurança emocional.",
    tips: ["Dê um abraço de pelo menos 20 segundos.", "Faça um carinho no cabelo ou mãos enquanto assistem algo.", "Priorize momentos de intimidade e conexão física plena.", "Andem de mãos dadas em público."],
  },
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    options: [
      { text: "Sinto-me amado(a) quando recebo elogios e palavras de incentivo.", language: LoveLanguage.WORDS_OF_AFFIRMATION },
      { text: "Sinto-me amado(a) quando recebo um abraço apertado ou um beijo carinhoso.", language: LoveLanguage.PHYSICAL_TOUCH },
    ],
  },
  {
    id: 2,
    options: [
      { text: "Valorizo quando temos conversas ativas sem distrações (celular, TV).", language: LoveLanguage.QUALITY_TIME },
      { text: "Valorizo quando você faz algo concreto para me ajudar, como cozinhar ou limpar.", language: LoveLanguage.ACTS_OF_SERVICE },
    ],
  },
  {
    id: 3,
    options: [
      { text: "Gosto de receber pequenos presentes ou lembranças que mostram que você pensou em mim.", language: LoveLanguage.RECEIVING_GIFTS },
      { text: "Gosto de passar um tempo de qualidade fazendo algo juntos, com atenção total.", language: LoveLanguage.QUALITY_TIME },
    ],
  },
  {
    id: 4,
    options: [
      { text: "Bilhetes carinhosos e mensagens de afeto significam muito para mim.", language: LoveLanguage.WORDS_OF_AFFIRMATION },
      { text: "Sinto-me cuidado(a) quando você conserta algo ou resolve uma tarefa doméstica para mim.", language: LoveLanguage.ACTS_OF_SERVICE },
    ],
  },
  {
    id: 5,
    options: [
      { text: "Andar de mãos dadas ou ter contato físico constante me faz sentir conectado(a).", language: LoveLanguage.PHYSICAL_TOUCH },
      { text: "Receber um presente inesperado me faz sentir especial e lembrado(a).", language: LoveLanguage.RECEIVING_GIFTS },
    ],
  },
  {
    id: 6,
    options: [
      { text: "Ouvir palavras de apreciação pelo que eu faço é essencial para mim.", language: LoveLanguage.WORDS_OF_AFFIRMATION },
      { text: "Ações práticas que aliviam meu dia a dia são a melhor prova de amor.", language: LoveLanguage.ACTS_OF_SERVICE },
    ],
  },
  {
    id: 7,
    options: [
      { text: "O toque físico é minha principal forma de sentir segurança emocional.", language: LoveLanguage.PHYSICAL_TOUCH },
      { text: "Valorizo o esforço de você escolher algo que eu gosto para me presentear.", language: LoveLanguage.RECEIVING_GIFTS },
    ],
  },
  {
    id: 8,
    options: [
      { text: "Prefiro um tempo de qualidade exclusivo do que ganhar qualquer presente.", language: LoveLanguage.QUALITY_TIME },
      { text: "Sinto-me amado(a) quando você assume uma responsabilidade minha para eu descansar.", language: LoveLanguage.ACTS_OF_SERVICE },
    ],
  },
  {
    id: 9,
    options: [
      { text: "Beijos, abraços e carinhos são fundamentais para nossa conexão.", language: LoveLanguage.PHYSICAL_TOUCH },
      { text: "Elogios sinceros sobre quem eu sou me dão muita confiança.", language: LoveLanguage.WORDS_OF_AFFIRMATION },
    ],
  },
  {
    id: 10,
    options: [
      { text: "Amo quando você me surpreende com um gesto físico de lembrança (um presente).", language: LoveLanguage.RECEIVING_GIFTS },
      { text: "Amo quando temos momentos de lazer com atenção total um ao outro.", language: LoveLanguage.QUALITY_TIME },
    ],
  },
  {
    id: 11,
    options: [
      { text: "Atos de serviço, como cuidar da casa, me fazem sentir muito amado(a).", language: LoveLanguage.ACTS_OF_SERVICE },
      { text: "O contato físico íntimo é vital para o meu bem-estar no relacionamento.", language: LoveLanguage.PHYSICAL_TOUCH },
    ],
  },
  {
    id: 12,
    options: [
      { text: "Palavras de incentivo nos meus projetos me fazem sentir apoiado(a).", language: LoveLanguage.WORDS_OF_AFFIRMATION },
      { text: "Ganhar algo, mesmo que simples, mostra que você me conhece e me valoriza.", language: LoveLanguage.RECEIVING_GIFTS },
    ],
  },
];

export const TUTORIAL_STEPS = [
  {
    title: "Bem-vindo à Conexão Blindada!",
    description: "Para começar a proteger seu relacionamento, você precisa se conectar ao seu parceiro. Crie uma sala ou entre em uma usando o código compartilhado.",
    icon: Users,
  },
  {
    title: "Radar de Clima",
    description: "Veja como está a 'pressão' no relacionamento. Se estiver alta, evite conflitos e use o Protocolo de Mansidão.",
    icon: CloudLightning,
  },
  {
    title: "Estado Diário",
    description: "Registre seu humor e energia. Isso ajuda seu parceiro a entender como te tratar hoje.",
    icon: Sun,
  },
  {
    title: "Missões Secretas",
    description: "Pequenos gestos diários baseados na linguagem do amor do seu parceiro. Faça sem que ele saiba!",
    icon: Sparkles,
  },
  {
    title: "Check-in Espiritual",
    description: "Um momento de reflexão e oração conjunta para fortalecer a base espiritual do casal.",
    icon: MessageSquare,
  },
  {
    title: "Mural de Honra",
    description: "Um espaço para agradecer e honrar seu parceiro publicamente (dentro do app).",
    icon: Heart,
  },
  {
    title: "Protocolo de Mansidão",
    description: "Sentiu que vai explodir? Ative o protocolo para uma pausa de 60 segundos e evite palavras que machucam.",
    icon: ShieldAlert,
  },
];

export const CONNECTION_QUIZ_QUESTIONS: ConnectionQuizQuestion[] = [
  {
    id: "c1",
    category: "Comunicação",
    question: "Com que frequência vocês conversam sobre seus sentimentos e planos futuros?",
    options: [
      { text: "Raramente ou nunca", score: 1 },
      { text: "Às vezes, quando há um problema", score: 2 },
      { text: "Frequentemente, temos boa abertura", score: 3 },
      { text: "Diariamente, é a base da nossa relação", score: 4 },
    ],
  },
  {
    id: "c2",
    category: "Comunicação",
    question: "Quando surge um conflito, como vocês costumam reagir?",
    options: [
      { text: "Gritos ou silêncio punitivo", score: 1 },
      { text: "Discutimos, mas demora para resolver", score: 2 },
      { text: "Tentamos conversar com calma", score: 3 },
      { text: "Buscamos entender o lado do outro e perdoar rápido", score: 4 },
    ],
  },
  {
    id: "i1",
    category: "Intimidade",
    question: "Como você avalia a demonstração de afeto físico (abraços, beijos, carinho) no dia a dia?",
    options: [
      { text: "Quase inexistente", score: 1 },
      { text: "Apenas em momentos específicos", score: 2 },
      { text: "Presente, mas poderia ser melhor", score: 3 },
      { text: "Muito frequente e natural", score: 4 },
    ],
  },
  {
    id: "i2",
    category: "Intimidade",
    question: "Vocês se sentem confortáveis em expressar suas necessidades e desejos um ao outro?",
    options: [
      { text: "Não, tenho medo da reação", score: 1 },
      { text: "Às vezes, dependendo do assunto", score: 2 },
      { text: "Sim, na maioria das vezes", score: 3 },
      { text: "Totalmente, temos confiança plena", score: 4 },
    ],
  },
  {
    id: "v1",
    category: "Valores e Espiritualidade",
    question: "Vocês compartilham dos mesmos valores e propósitos de vida?",
    options: [
      { text: "Temos muitas divergências", score: 1 },
      { text: "Alguns sim, outros não", score: 2 },
      { text: "A maioria sim, estamos alinhados", score: 3 },
      { text: "Sim, caminhamos na mesma direção", score: 4 },
    ],
  },
  {
    id: "v2",
    category: "Valores e Espiritualidade",
    question: "Com que frequência vocês oram ou buscam crescimento espiritual juntos?",
    options: [
      { text: "Nunca", score: 1 },
      { text: "Raramente", score: 2 },
      { text: "Às vezes", score: 3 },
      { text: "Regularmente, é prioridade", score: 4 },
    ],
  },
  {
    id: "t1",
    category: "Tempo e Lazer",
    question: "Vocês reservam um tempo de qualidade exclusivo para o casal (sem filhos, trabalho ou celular)?",
    options: [
      { text: "Quase nunca temos tempo", score: 1 },
      { text: "Uma vez por mês ou menos", score: 2 },
      { text: "Uma vez por semana", score: 3 },
      { text: "Várias vezes por semana", score: 4 },
    ],
  },
];
