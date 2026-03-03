export enum LoveLanguage {
  WORDS_OF_AFFIRMATION = "Palavras de Afirmação",
  ACTS_OF_SERVICE = "Atos de Serviço",
  RECEIVING_GIFTS = "Receber Presentes",
  QUALITY_TIME = "Tempo de Qualidade",
  PHYSICAL_TOUCH = "Toque Físico",
}

export interface UserProfile {
  id: string;
  name: string;
  gender?: 'Homem' | 'Mulher';
  loveLanguage?: LoveLanguage;
  secondaryLoveLanguage?: LoveLanguage;
  email?: string;
  completedTasks?: string[];
  relationshipNotes?: string;
  mood?: string;
  energy?: number;
  cyclePhase?: string;
  loveCoins?: number;
}

export interface AuthResponse {
  user: UserProfile;
  token: string;
  coupleId?: string;
}

export interface CoupleState {
  roomId: string;
  users: Record<string, UserProfile>;
  relationshipContext?: string;
  dailyMissions?: DailyTask[];
  connectionQuizResults?: Record<string, ConnectionQuizResult>; // userId -> result
  gratitudeNotes?: GratitudeNote[];
  spiritualCheckIn?: SpiritualCheckIn;
  redeemedRewards?: RedeemedReward[];
  isMeeknessModeActive?: boolean;
  meeknessModeStarterId?: string;
}

export interface SpiritualCheckIn {
  id: string;
  date: string;
  verse: string;
  reflection: string;
  question: string;
  answers: Record<string, string>; // userId -> answer
}

export interface GratitudeNote {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: string;
}

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  category: "Blindagem" | "Linguagem";
  targetLanguage?: LoveLanguage;
  gender?: 'Homem' | 'Mulher';
}

export interface QuizQuestion {
  id: number;
  options: {
    text: string;
    language: LoveLanguage;
  }[];
}

export interface ConnectionQuizQuestion {
  id: string;
  category: string;
  question: string;
  options: {
    text: string;
    score: number;
  }[];
}

export interface ConnectionQuizResult {
  userId: string;
  scores: Record<string, number>; // category -> average score
  timestamp: string;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  cost: number;
  icon: string;
}

export interface RedeemedReward {
  id: string;
  userId: string;
  rewardId: string;
  title: string;
  timestamp: string;
  status: 'pending' | 'used';
}
