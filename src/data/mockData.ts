export const currentStudent = {
  name: "Lucas Mendes",
  streak: 12,
  francs: 340,
  avatar: "LM",
};

export const pendingActivities = [
  { id: "1", title: "Les verbes du premier groupe", teacher: "Profa. Marie Dupont", deadline: "15 Abr", type: "multiple_choice" as const },
  { id: "2", title: "Vocabulaire — La famille", teacher: "Profa. Marie Dupont", deadline: "17 Abr", type: "fill_blank" as const },
  { id: "3", title: "Rédaction — Ma journée", teacher: "Prof. Jean Leclerc", deadline: "20 Abr", type: "open_answer" as const },
];

export const dailyLessons = [
  { id: "1", title: "Au marché", description: "Negociar preços e comprar alimentos", progress: 60, icon: "🛒" },
  { id: "2", title: "Chez le médecin", description: "Descrever sintomas e entender instruções", progress: 30, icon: "🏥" },
  { id: "3", title: "Au restaurant", description: "Fazer pedidos e pagar a conta", progress: 0, icon: "🍽️" },
  { id: "4", title: "À la gare", description: "Comprar passagens e pedir informações", progress: 0, icon: "🚂" },
];

export const classRanking = [
  { position: 1, name: "Ana Beatriz", avatar: "AB", points: 1250 },
  { position: 2, name: "Lucas Mendes", avatar: "LM", points: 1180 },
  { position: 3, name: "Sofia Oliveira", avatar: "SO", points: 1050 },
  { position: 4, name: "Pedro Santos", avatar: "PS", points: 980 },
  { position: 5, name: "Julia Costa", avatar: "JC", points: 920 },
];

export const activityQuestions = [
  {
    id: "q1",
    type: "multiple_choice" as const,
    statement: "Quel est le passé composé du verbe « manger » avec « je » ?",
    options: ["J'ai mangé", "Je suis mangé", "J'avais mangé", "Je mangeais"],
    correct: 0,
  },
  {
    id: "q2",
    type: "fill_blank" as const,
    statement: "Complétez : « Hier, nous ______ au cinéma. » (aller)",
    correct: "sommes allés",
  },
  {
    id: "q3",
    type: "multiple_choice" as const,
    statement: "Quel article défini accompagne « école » ?",
    options: ["le", "la", "l'", "les"],
    correct: 2,
  },
  {
    id: "q4",
    type: "open_answer" as const,
    statement: "Décrivez votre routine du matin en 2-3 phrases en français.",
  },
];

export const lessonScenario = {
  title: "Au marché",
  icon: "🛒",
  phases: [
    {
      id: "p1",
      phrase: "Bonjour ! Je voudrais des pommes, s'il vous plaît.",
      context: "Você chega à barraca de frutas e quer comprar maçãs.",
      options: [
        { text: "Combien ça coûte ?", correct: true },
        { text: "Je suis fatigué.", correct: false },
        { text: "Où est la gare ?", correct: false },
      ],
    },
    {
      id: "p2",
      phrase: "C'est deux euros le kilo. Combien en voulez-vous ?",
      context: "O vendedor informa o preço. Você quer 3 quilos.",
      options: [
        { text: "Je n'aime pas les pommes.", correct: false },
        { text: "Trois kilos, s'il vous plaît.", correct: true },
        { text: "Il fait beau aujourd'hui.", correct: false },
      ],
    },
    {
      id: "p3",
      phrase: "Voilà ! Ça fait six euros. Vous payez comment ?",
      context: "O vendedor pergunta como você vai pagar.",
      options: [
        { text: "En espèces, s'il vous plaît.", correct: true },
        { text: "Je voudrais un café.", correct: false },
        { text: "Merci, au revoir !", correct: false },
      ],
    },
    {
      id: "p4",
      phrase: "Merci ! Vous voulez autre chose ?",
      context: "O vendedor pergunta se você quer mais alguma coisa.",
      options: [
        { text: "Non, merci. Bonne journée !", correct: true },
        { text: "Je suis étudiant.", correct: false },
        { text: "Quelle heure est-il ?", correct: false },
      ],
    },
  ],
};

export const teacherData = {
  name: "Marie Dupont",
  classes: [
    { id: "c1", name: "Francês 2B — Tarde", students: 28 },
    { id: "c2", name: "Francês 1A — Manhã", students: 32 },
    { id: "c3", name: "Francês 3C — Noite", students: 22 },
  ],
  activities: [
    { id: "a1", title: "Les verbes du premier groupe", class: "Francês 2B — Tarde", deadline: "15 Abr", submitted: 22, total: 28 },
    { id: "a2", title: "Vocabulaire — La famille", class: "Francês 2B — Tarde", deadline: "17 Abr", submitted: 15, total: 28 },
    { id: "a3", title: "Compréhension orale — Dialogue", class: "Francês 1A — Manhã", deadline: "18 Abr", submitted: 30, total: 32 },
    { id: "a4", title: "Rédaction — Ma ville", class: "Francês 3C — Noite", deadline: "20 Abr", submitted: 8, total: 22 },
  ],
};
