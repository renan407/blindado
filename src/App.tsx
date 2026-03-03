/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Shield, 
  BookOpen, 
  MessageCircle, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles,
  RefreshCw,
  User,
  Users,
  Link as LinkIcon,
  Copy,
  LogOut,
  Mail,
  Lock,
  ChevronRight,
  Info,
  Sun,
  Battery,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Zap,
  Smile,
  Frown,
  CloudLightning,
  Moon,
  Coffee,
  Quote,
  MessageSquare,
  AlertTriangle,
  Wind,
  CloudRain,
  ShieldAlert,
  Eye,
  EyeOff,
  Timer,
  X,
  Sprout,
  Flower,
  Flower2,
  TreeDeciduous,
  Coins,
  Ticket,
  Gift,
  Bell
} from 'lucide-react';
import { LoveLanguage, UserProfile, DailyTask, CoupleState, ConnectionQuizResult, ConnectionQuizQuestion, GratitudeNote, SpiritualCheckIn, Reward } from './types';
import { LOVE_LANGUAGES_INFO, QUIZ_QUESTIONS, CONNECTION_QUIZ_QUESTIONS, TUTORIAL_STEPS } from './constants';
import { getMarriageAdvice, generateDailyMissions, generateConnectionQuizQuestions, generateSpiritualCheckIn } from './services/geminiService';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { io, Socket } from 'socket.io-client';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MOODS = [
  { id: "Radiante", label: "Radiante", icon: Sun, color: "text-amber-500", bg: "bg-amber-50", border: "border-amber-200" },
  { id: "Feliz", label: "Feliz", icon: Smile, color: "text-emerald-500", bg: "bg-emerald-50", border: "border-emerald-200" },
  { id: "Normal", label: "Normal", icon: Coffee, color: "text-zinc-500", bg: "bg-zinc-50", border: "border-zinc-200" },
  { id: "Cansada", label: "Cansada", icon: Moon, color: "text-blue-500", bg: "bg-blue-50", border: "border-blue-200" },
  { id: "Estressada", label: "Estressada", icon: CloudLightning, color: "text-rose-500", bg: "bg-rose-50", border: "border-rose-200" },
  { id: "Sensível", label: "Sensível", icon: Heart, color: "text-purple-500", bg: "bg-purple-50", border: "border-purple-200" },
  { id: "Triste", label: "Triste", icon: Frown, color: "text-indigo-500", bg: "bg-indigo-50", border: "border-indigo-200" },
];

const REWARDS: Reward[] = [
  { id: '1', title: 'Massagem Relaxante', description: '20 minutos de massagem do seu parceiro.', cost: 50, icon: 'Heart' },
  { id: '2', title: 'Escolher o Filme', description: 'Você escolhe o que assistir hoje sem discussão.', cost: 30, icon: 'Ticket' },
  { id: '3', title: 'Jantar Especial', description: 'Seu parceiro prepara ou pede seu prato favorito.', cost: 100, icon: 'Coffee' },
  { id: '4', title: 'Vale Beijo Apaixonado', description: 'Um beijo digno de cinema.', cost: 10, icon: 'Zap' },
  { id: '5', title: 'Livre da Louça', description: 'Seu parceiro lava a louça por um dia inteiro.', cost: 40, icon: 'CheckCircle2' },
];

export default function App() {
  const [step, setStep] = useState<'auth' | 'quiz' | 'lobby' | 'dashboard' | 'ai' | 'connectionQuiz' | 'forgot-password'>('auth');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('profile');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [roomId, setRoomId] = useState(() => {
    try {
      return localStorage.getItem('roomId') || '';
    } catch (e) {
      return '';
    }
  });
  const [coupleState, setCoupleState] = useState<CoupleState | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScores, setQuizScores] = useState<Record<LoveLanguage, number>>({
    [LoveLanguage.WORDS_OF_AFFIRMATION]: 0,
    [LoveLanguage.ACTS_OF_SERVICE]: 0,
    [LoveLanguage.RECEIVING_GIFTS]: 0,
    [LoveLanguage.QUALITY_TIME]: 0,
    [LoveLanguage.PHYSICAL_TOUCH]: 0,
  });
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [reminders, setReminders] = useState<any[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationsEnabled(Notification.permission === 'granted');
    }
  }, []);

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    setNotificationsEnabled(permission === 'granted');
    if (permission === 'granted') {
      new Notification("Conexão Blindada", {
        body: "Notificações ativadas com sucesso!",
      });
    }
  };
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isRoomActionLoading, setIsRoomActionLoading] = useState(false);
  const [authData, setAuthData] = useState({ name: '', email: '', password: '', gender: 'Homem' as any });
  const [error, setError] = useState('');
  const [localContext, setLocalContext] = useState('');
  const [localNotes, setLocalNotes] = useState('');
  const [isGeneratingMissions, setIsGeneratingMissions] = useState(false);
  const [connectionQuizIndex, setConnectionQuizIndex] = useState(0);
  const [connectionQuizAnswers, setConnectionQuizAnswers] = useState<Record<string, number>>({});
  const [dynamicQuizQuestions, setDynamicQuizQuestions] = useState<ConnectionQuizQuestion[]>([]);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const [gratitudeContent, setGratitudeContent] = useState('');
  const [spiritualAnswer, setSpiritualAnswer] = useState('');
  const [isGeneratingSpiritual, setIsGeneratingSpiritual] = useState(false);
  const [meeknessTimer, setMeeknessTimer] = useState(60);
  const [showQuizResult, setShowQuizResult] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [tutorialIndex, setTutorialIndex] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const getClimateRadar = () => {
    if (!coupleState) return { label: "Estável", color: "text-emerald-500", bg: "bg-emerald-50", icon: Sun, pressure: 20 };
    const users = Object.values(coupleState.users);
    if (users.length < 2) return { label: "Estável", color: "text-emerald-500", bg: "bg-emerald-50", icon: Sun, pressure: 20 };

    let riskScore = 0;
    users.forEach(u => {
      // Mood risk
      if (['triste', 'irritado', 'cansado'].includes(u.mood || '')) riskScore += 20;
      if (u.mood === 'irritado') riskScore += 10;
      
      // Energy risk
      if ((u.energy || 3) <= 2) riskScore += 15;
      
      // Cycle risk
      if (u.cyclePhase === 'TPM' || u.cyclePhase === 'Menstruada') riskScore += 20;
    });

    if (riskScore >= 60) return { label: "Tempestade Próxima", color: "text-rose-500", bg: "bg-rose-50", icon: CloudLightning, pressure: 90, warning: "Alta reatividade detectada. Use o Filtro de Mansidão." };
    if (riskScore >= 30) return { label: "Instável", color: "text-amber-500", bg: "bg-amber-50", icon: CloudRain, pressure: 50, warning: "Clima sensível. Evite assuntos polêmicos agora." };
    if (riskScore >= 15) return { label: "Brisa Leve", color: "text-indigo-500", bg: "bg-indigo-50", icon: Wind, pressure: 30 };
    
    return { label: "Céu Limpo", color: "text-emerald-500", bg: "bg-emerald-50", icon: Sun, pressure: 10 };
  };

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('theme') === 'dark';
      } catch (e) {
        console.warn('localStorage not accessible for theme:', e);
        return false;
      }
    }
    return false;
  });

  useEffect(() => {
    if (profile && step === 'auth') {
      console.log("Auto-navigating based on profile...");
      if (roomId) setStep('dashboard');
      else if (!profile.loveLanguage) setStep('quiz');
      else setStep('lobby');
    }
  }, [profile, roomId]);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    if (darkMode) {
      root.classList.add('dark');
      body.classList.add('dark');
      try {
        localStorage.setItem('theme', 'dark');
      } catch (e) {}
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
      try {
        localStorage.setItem('theme', 'light');
      } catch (e) {}
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      if (profile) {
        localStorage.setItem('profile', JSON.stringify(profile));
      } else {
        localStorage.removeItem('profile');
      }
    } catch (e) {}
  }, [profile]);

  useEffect(() => {
    try {
      if (roomId) {
        localStorage.setItem('roomId', roomId);
      } else {
        localStorage.removeItem('roomId');
      }
    } catch (e) {}
  }, [roomId]);

  useEffect(() => {
    try {
      if ((step === 'dashboard' || step === 'lobby') && profile && !localStorage.getItem('tutorial_seen')) {
        setShowTutorial(true);
      }
    } catch (e) {}
  }, [step, profile]);

  const handleFinishTutorial = () => {
    setShowTutorial(false);
    try {
      localStorage.setItem('tutorial_seen', 'true');
    } catch (e) {}
  };

  const handleFinishQuizResult = () => {
    setShowQuizResult(false);
    setStep(roomId ? 'dashboard' : 'lobby');
  };

  useEffect(() => {
    let interval: any;
    if (coupleState?.isMeeknessModeActive && meeknessTimer > 0) {
      interval = setInterval(() => {
        setMeeknessTimer((prev) => prev - 1);
      }, 1000);
    } else if (!coupleState?.isMeeknessModeActive) {
      setMeeknessTimer(60);
    }
    return () => clearInterval(interval);
  }, [coupleState?.isMeeknessModeActive, meeknessTimer]);

  const forceGenerateMissions = async () => {
    if (!coupleState || !roomId || isGeneratingMissions) return;
    const users = Object.values(coupleState.users);
    if (users.length >= 1) {
      setIsGeneratingMissions(true);
      try {
        const u1 = `Nome: ${users[0].name}, Sexo: ${users[0].gender}, Linguagem Primária: ${users[0].loveLanguage}, Linguagem Secundária: ${users[0].secondaryLoveLanguage}, Humor: ${users[0].mood}, Energia: ${users[0].energy}, Ciclo: ${users[0].cyclePhase}`;
        const u2 = users[1] ? `Nome: ${users[1].name}, Sexo: ${users[1].gender}, Linguagem Primária: ${users[1].loveLanguage}, Linguagem Secundária: ${users[1].secondaryLoveLanguage}, Humor: ${users[1].mood}, Energia: ${users[1].energy}, Ciclo: ${users[1].cyclePhase}` : "Aguardando parceiro";
        const context = coupleState.relationshipContext || "";
        
        const gratitudeStr = coupleState.gratitudeNotes?.map(n => `${n.userName}: ${n.content}`).join('\n') || "Nenhuma nota de honra ainda.";

        const quizResultsStr = coupleState.connectionQuizResults 
          ? JSON.stringify(Object.values(coupleState.connectionQuizResults).map(r => ({ user: coupleState.users[r.userId]?.name, scores: r.scores })))
          : "";

        const missions = await generateDailyMissions(u1, u2, context, quizResultsStr + "\n\nNOTAS DE HONRA/GRATIDÃO:\n" + gratitudeStr);
        if (missions && missions.length > 0) {
          emitSocket('set-daily-missions', { roomId, missions });
        }
      } catch (e) {
        console.error("Manual mission generation failed", e);
      } finally {
        setIsGeneratingMissions(false);
      }
    }
  };

  const forceGenerateSpiritual = async () => {
    if (!coupleState || !roomId || isGeneratingSpiritual) return;
    const users = Object.values(coupleState.users);
    if (users.length >= 1) {
      setIsGeneratingSpiritual(true);
      try {
        const u1 = `Nome: ${users[0].name}, Sexo: ${users[0].gender}, Linguagem Primária: ${users[0].loveLanguage}, Linguagem Secundária: ${users[0].secondaryLoveLanguage}, Humor: ${users[0].mood}, Energia: ${users[0].energy}, Ciclo: ${users[0].cyclePhase}`;
        const u2 = users[1] ? `Nome: ${users[1].name}, Sexo: ${users[1].gender}, Linguagem Primária: ${users[1].loveLanguage}, Linguagem Secundária: ${users[1].secondaryLoveLanguage}, Humor: ${users[1].mood}, Energia: ${users[1].energy}, Ciclo: ${users[1].cyclePhase}` : "Aguardando parceiro";
        const context = coupleState.relationshipContext || "";
        const quizResultsStr = coupleState.connectionQuizResults ? JSON.stringify(coupleState.connectionQuizResults) : "";
        
        const checkIn = await generateSpiritualCheckIn(u1, u2, context, quizResultsStr);
        emitSocket('set-spiritual-checkin', { roomId, checkIn });
      } catch (e) {
        console.error("Spiritual generation failed", e);
      } finally {
        setIsGeneratingSpiritual(false);
      }
    }
  };

  // Initialize Socket
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    console.log("Initializing socket...");
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log("Socket connected:", newSocket.id);
    });

    newSocket.on('room-state', (state: CoupleState) => {
      console.log("Received room-state:", state);
      setCoupleState(state);
    });

    newSocket.on('disconnect', () => {
      console.log("Socket disconnected");
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Join room automatically when roomId is set or socket reconnects
  useEffect(() => {
    if (roomId && socket) {
      const join = () => {
        console.log("Joining room:", roomId);
        socket.emit('join-room', roomId);
      };
      
      if (socket.connected) {
        join();
      }
      
      socket.on('connect', join);
      return () => {
        socket.off('connect', join);
      };
    }
  }, [roomId, socket]);

  const emitSocket = (event: string, data: any) => {
    if (socket) {
      socket.emit(event, data);
    }
  };

  // Sync local state with global state when it arrives, but only if not typing
  useEffect(() => {
    if (coupleState?.relationshipContext !== undefined && document.activeElement?.id !== 'context-textarea') {
      setLocalContext(coupleState.relationshipContext);
    }
  }, [coupleState?.relationshipContext]);

  useEffect(() => {
    if (profile && coupleState?.users[profile.id]?.relationshipNotes !== undefined && document.activeElement?.id !== 'notes-textarea') {
      setLocalNotes(coupleState.users[profile.id].relationshipNotes || '');
    }
  }, [coupleState?.users, profile]);

  // Generate Daily Missions if missing
  useEffect(() => {
    const checkAndGenerateMissions = async () => {
      if (step === 'dashboard' && coupleState && !coupleState.dailyMissions && !isGeneratingMissions) {
        const users = Object.values(coupleState.users);
        if (users.length >= 1) { // Allow generation even with 1 user
          setIsGeneratingMissions(true);
          const u1 = `Nome: ${users[0].name}, Sexo: ${users[0].gender}, Linguagem Primária: ${users[0].loveLanguage}, Linguagem Secundária: ${users[0].secondaryLoveLanguage}, Humor: ${users[0].mood}, Energia: ${users[0].energy}, Ciclo: ${users[0].cyclePhase}`;
          const u2 = users[1] ? `Nome: ${users[1].name}, Sexo: ${users[1].gender}, Linguagem Primária: ${users[1].loveLanguage}, Linguagem Secundária: ${users[1].secondaryLoveLanguage}, Humor: ${users[1].mood}, Energia: ${users[1].energy}, Ciclo: ${users[1].cyclePhase}` : "Aguardando parceiro";
          const context = coupleState.relationshipContext || "";
          
          try {
            const quizResultsStr = coupleState.connectionQuizResults 
              ? JSON.stringify(Object.values(coupleState.connectionQuizResults).map(r => ({ user: coupleState.users[r.userId]?.name, scores: r.scores })))
              : "";
            const missions = await generateDailyMissions(u1, u2, context, quizResultsStr);
            if (missions && missions.length > 0) {
              emitSocket('set-daily-missions', { roomId, missions });
            }
          } catch (e) {
            console.error("Failed to generate missions", e);
          } finally {
            setIsGeneratingMissions(false);
          }
        }
      }
    };
    checkAndGenerateMissions();
  }, [step, coupleState?.dailyMissions, isGeneratingMissions, roomId]);

  // Auth Logic
  const handleAuth = async () => {
    setError('');
    
    if (!authData.email || !authData.password) {
      setError('E-mail e senha são obrigatórios');
      return;
    }
    
    if (authMode === 'signup' && (!authData.name || !authData.gender)) {
      setError('Todos os campos são obrigatórios');
      return;
    }

    setIsAuthLoading(true);
    const endpoint = authMode === 'signup' ? '/api/signup' : '/api/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData),
      });
      const data = await res.json();
      if (res.ok) {
        try {
          localStorage.removeItem('tutorial_seen');
        } catch (e) {}
        setProfile(data.user);
        if (data.coupleId) {
          setRoomId(data.coupleId);
          emitSocket('join-room', data.coupleId);
          setStep('dashboard');
        } else if (!data.user.loveLanguage) {
          setStep('quiz');
        } else {
          setStep('lobby');
        }
      } else {
        setError(data.error || 'Ocorreu um erro inesperado');
      }
    } catch (e) {
      setError('Erro de conexão com o servidor');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleConnectionQuizAnswer = (score: number) => {
    const questions = dynamicQuizQuestions.length > 0 ? dynamicQuizQuestions : CONNECTION_QUIZ_QUESTIONS;
    const question = questions[connectionQuizIndex];
    const newAnswers = { ...connectionQuizAnswers, [question.id]: score };
    setConnectionQuizAnswers(newAnswers);

    if (connectionQuizIndex < questions.length - 1) {
      setConnectionQuizIndex(connectionQuizIndex + 1);
    } else {
      // Calculate results by category
      const results: Record<string, number[]> = {};
      questions.forEach(q => {
        if (!results[q.category]) results[q.category] = [];
        results[q.category].push(newAnswers[q.id]);
      });

      const finalScores: Record<string, number> = {};
      Object.entries(results).forEach(([cat, scores]) => {
        finalScores[cat] = scores.reduce((a, b) => a + b, 0) / scores.length;
      });

      if (profile && roomId) {
        emitSocket('submit-connection-quiz', { roomId, userId: profile.id, scores: finalScores });
      }
      setStep('dashboard');
      setConnectionQuizIndex(0);
      setConnectionQuizAnswers({});
      setDynamicQuizQuestions([]);
    }
  };

  const startConnectionQuiz = async () => {
    if (!coupleState || !profile) return;
    setIsQuizLoading(true);
    setStep('connectionQuiz');
    setConnectionQuizIndex(0);
    setConnectionQuizAnswers({});
    
    const user = coupleState.users[profile.id] || profile;
    const partnerUser = Object.values(coupleState.users).find(u => u.id !== profile.id);
    
    const uProfile = `Nome: ${user.name}, Humor: ${user.mood}, Energia: ${user.energy}, Ciclo: ${user.cyclePhase}`;
    const pProfile = partnerUser ? `Nome: ${partnerUser.name}, Humor: ${partnerUser.mood}, Energia: ${partnerUser.energy}, Ciclo: ${partnerUser.cyclePhase}` : "Aguardando parceiro";
    const context = coupleState.relationshipContext || "";
    
    try {
      const questions = await generateConnectionQuizQuestions(uProfile, pProfile, context);
      if (questions.length > 0) {
        setDynamicQuizQuestions(questions);
      } else {
        setDynamicQuizQuestions(CONNECTION_QUIZ_QUESTIONS);
      }
    } catch (e) {
      setDynamicQuizQuestions(CONNECTION_QUIZ_QUESTIONS);
    } finally {
      setIsQuizLoading(false);
    }
  };

  const createRoom = async () => {
    if (!profile) return;
    setError('');
    setIsRoomActionLoading(true);
    try {
      const res = await fetch('/api/couple/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: profile.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setRoomId(data.coupleId);
        emitSocket('join-room', data.coupleId);
        setStep('dashboard');
      } else {
        setError(data.error || 'Erro ao criar sala');
      }
    } catch (e) {
      setError('Erro de conexão ao criar sala');
    } finally {
      setIsRoomActionLoading(false);
    }
  };

  const joinRoom = async (id: string) => {
    if (!profile) return;
    if (!id) {
      setError('Por favor, insira um código');
      return;
    }
    setError('');
    setIsRoomActionLoading(true);
    try {
      const res = await fetch('/api/couple/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: profile.id, coupleId: id }),
      });
      const data = await res.json();
      if (res.ok) {
        setRoomId(id);
        emitSocket('join-room', id);
        setStep('dashboard');
      } else {
        setError(data.error || 'Código inválido');
      }
    } catch (e) {
      setError('Erro de conexão ao entrar na sala');
    } finally {
      setIsRoomActionLoading(false);
    }
  };

  useEffect(() => {
    if (step === 'dashboard' && coupleState && profile) {
      const newReminders = [];
      const currentProfile = coupleState.users[profile.id] || profile;
      const partner = Object.values(coupleState.users).find(u => u.id !== profile.id);
      const climate = getClimateRadar();

      // 1. Mood Reminder
      if (!currentProfile.mood) {
        newReminders.push({
          id: 'mood',
          type: 'action',
          title: 'Como você está?',
          description: 'Registre seu humor para que seu parceiro saiba como te tratar hoje.',
          icon: Sun,
          action: () => {
            const el = document.getElementById('mood-tracker');
            el?.scrollIntoView({ behavior: 'smooth' });
          }
        });
      }

      // 2. Mission Reminder
      const pendingMissions = coupleState.dailyMissions?.filter(m => 
        !currentProfile.completedTasks?.includes(m.id) && 
        (!m.gender || m.gender === profile.gender)
      );
      if (pendingMissions && pendingMissions.length > 0) {
        newReminders.push({
          id: 'mission',
          type: 'info',
          title: 'Missão Pendente',
          description: `Você ainda tem ${pendingMissions.length} missão(ões) secreta(s) para hoje!`,
          icon: Sparkles,
          action: () => {
            const el = document.getElementById('missions-section');
            el?.scrollIntoView({ behavior: 'smooth' });
          }
        });
      }

      // 3. Partner Low Energy
      if (partner && partner.energy && partner.energy <= 2) {
        newReminders.push({
          id: 'partner-energy',
          type: 'warning',
          title: `${partner.name} está sem energia`,
          description: 'Seu parceiro(a) está exausto. Que tal um gesto de serviço ou um carinho extra?',
          icon: BatteryLow,
          action: () => setShowRewards(true)
        });
      }

      // 4. Pending Rewards (Coupons)
      const myPendingRewards = coupleState.redeemedRewards?.filter(r => r.userId === profile.id && r.status === 'pending');
      const partnerPendingRewards = coupleState.redeemedRewards?.filter(r => r.userId !== profile.id && r.status === 'pending');
      
      if (partnerPendingRewards && partnerPendingRewards.length > 0) {
        newReminders.push({
          id: 'redeemed-partner',
          type: 'success',
          title: 'Dívida de Amor!',
          description: `${partner?.name} resgatou ${partnerPendingRewards.length} cupom(ns). Hora de honrar!`,
          icon: Gift,
          action: () => setShowRewards(true)
        });
      }

      // 5. Climate Pressure
      if (climate.pressure > 70) {
        newReminders.push({
          id: 'climate',
          type: 'warning',
          title: 'Clima Tenso!',
          description: 'A pressão está alta. Evite discussões agora e use palavras de mansidão.',
          icon: ShieldAlert,
          action: () => emitSocket('toggle-meekness', { roomId, userId: profile.id, active: true })
        });
      }

      if (newReminders.length > reminders.length && notificationsEnabled) {
        const latest = newReminders[0];
        if (latest.type === 'warning' || latest.type === 'action') {
          new Notification("Atenção no Conexão Blindada", {
            body: latest.title + ": " + latest.description,
          });
        }
      }

      setReminders(newReminders);
    }
  }, [coupleState, profile, step]);

  const handleQuizAnswer = (lang: LoveLanguage) => {
    const newScores = { ...quizScores, [lang]: quizScores[lang] + 1 };
    setQuizScores(newScores);
    if (quizIndex < QUIZ_QUESTIONS.length - 1) {
      setQuizIndex(quizIndex + 1);
    } else {
      const sorted = Object.entries(newScores).sort((a, b) => b[1] - a[1]);
      const primary = sorted[0][0] as LoveLanguage;
      const secondary = sorted[1][0] as LoveLanguage;
      
      if (profile) {
        const updatedProfile = { ...profile, loveLanguage: primary, secondaryLoveLanguage: secondary };
        setProfile(updatedProfile);
        emitSocket('update-profile', { roomId, userId: profile.id, loveLanguage: primary, secondaryLoveLanguage: secondary });
        setShowQuizResult(true);
      }
    }
  };

  const handleGetAdvice = async () => {
    if (!coupleState || !profile) return;
    setIsAiLoading(true);
    
    const user = coupleState.users[profile.id] || profile;
    const partnerUser = Object.values(coupleState.users).find(u => u.id !== profile.id);
    
    const userCtx = `Nome: ${user.name}, Sexo: ${user.gender}, Linguagem Primária: ${user.loveLanguage || 'Não definida'}, Linguagem Secundária: ${user.secondaryLoveLanguage || 'Não definida'}, Humor: ${user.mood || 'Não informado'}, Energia: ${user.energy || 3}, Ciclo: ${user.cyclePhase || 'Não informado'}, Notas Individuais: ${user.relationshipNotes || 'Nenhuma'}`;
    const partnerCtx = partnerUser 
      ? `Nome: ${partnerUser.name}, Sexo: ${partnerUser.gender}, Linguagem Primária: ${partnerUser.loveLanguage || 'Não definida'}, Linguagem Secundária: ${partnerUser.secondaryLoveLanguage || 'Não definida'}, Humor: ${partnerUser.mood || 'Não informado'}, Energia: ${partnerUser.energy || 3}, Ciclo: ${partnerUser.cyclePhase || 'Não informado'}`
      : "Ainda não conectado";

    const gratitudeStr = coupleState.gratitudeNotes?.map(n => `${n.userName}: ${n.content}`).join('\n') || "Nenhuma nota de honra ainda.";

    const quizResultsStr = coupleState.connectionQuizResults 
      ? JSON.stringify(Object.values(coupleState.connectionQuizResults).map(r => ({ user: coupleState.users[r.userId]?.name, scores: r.scores })))
      : "";

    const advice = await getMarriageAdvice(userCtx, partnerCtx, coupleState.relationshipContext || "", quizResultsStr + "\n\nNOTAS DE HONRA/GRATIDÃO:\n" + gratitudeStr);
    setAiAdvice(advice || "");
    setIsAiLoading(false);
  };

  const partner = coupleState && profile ? Object.values(coupleState.users).find(u => u.id !== profile.id) : null;
  const currentProfile = (coupleState && profile && coupleState.users[profile.id]) ? coupleState.users[profile.id] : profile;

  const myTasks = (coupleState?.dailyMissions || []).filter(task => {
    // Filter by gender if specified
    if (task.gender && profile?.gender && task.gender !== profile.gender) return false;
    return true;
  });

  const connectionProgress = coupleState ? Object.values(coupleState.users).reduce((acc, u) => acc + (u.completedTasks?.length || 0), 0) : 0;
  const totalPossibleTasks = (myTasks.length * 2) || 12; // 6 tasks for each partner

  const climate = getClimateRadar();

  const totalTasksCompleted = coupleState ? Object.values(coupleState.users).reduce((acc, u) => acc + (u.completedTasks?.length || 0), 0) : 0;
  const getGardenIcon = () => {
    if (totalTasksCompleted >= 31) return { icon: TreeDeciduous, label: "Floresta da Blindagem", color: "text-emerald-600" };
    if (totalTasksCompleted >= 16) return { icon: Flower2, label: "Jardim Florescendo", color: "text-rose-500" };
    if (totalTasksCompleted >= 6) return { icon: Flower, label: "Primeiras Flores", color: "text-amber-500" };
    return { icon: Sprout, label: "Semente da Conexão", color: "text-lime-500" };
  };
  const garden = getGardenIcon();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans selection:bg-indigo-100 selection:text-indigo-900 transition-colors duration-300">
      <header className="p-4 sm:p-6 flex justify-between items-center bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">Conexão Blindada</h1>
        </div>
        <div className="flex items-center gap-2">
          {profile && (
            <button 
              onClick={() => {
                setTutorialIndex(0);
                setShowTutorial(true);
              }}
              className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              title="Ajuda"
            >
              <Info className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            title={darkMode ? "Modo Claro" : "Modo Escuro"}
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          {profile && (
            <button 
              onClick={() => {
                setProfile(null);
                setCoupleState(null);
                setRoomId('');
                setStep('auth');
                setError('');
              }}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full text-zinc-500 dark:text-zinc-400 transition-colors"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4 sm:p-6 pb-24">
        <AnimatePresence>
          {step === 'forgot-password' && (
            <motion.div 
              key="forgot-password"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8 py-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-extrabold tracking-tight">Recuperar Senha</h2>
                <p className="text-zinc-500">Enviaremos um link de recuperação para seu e-mail.</p>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-6">
                {recoveryMessage && (
                  <div className={cn(
                    "p-4 rounded-2xl border text-sm",
                    recoveryMessage.type === 'success' 
                      ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30"
                      : "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/30"
                  )}>
                    {recoveryMessage.text}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase ml-1">E-mail cadastrado</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input 
                      type="email" 
                      value={forgotPasswordEmail}
                      onChange={e => setForgotPasswordEmail(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-indigo-500/20 outline-none text-zinc-900 dark:text-zinc-100"
                      placeholder="seu@email.com"
                    />
                  </div>
                </div>

                <button 
                  onClick={async () => {
                    if (!forgotPasswordEmail) {
                      setRecoveryMessage({ type: 'error', text: 'Por favor, insira seu e-mail.' });
                      return;
                    }
                    setIsRecovering(true);
                    setRecoveryMessage(null);
                    try {
                      const res = await fetch('/api/forgot-password', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: forgotPasswordEmail }),
                      });
                      const data = await res.json();
                      if (res.ok) {
                        setRecoveryMessage({ type: 'success', text: 'E-mail de recuperação enviado com sucesso! Verifique sua caixa de entrada.' });
                      } else {
                        setRecoveryMessage({ type: 'error', text: data.error || 'Erro ao enviar e-mail.' });
                      }
                    } catch (e) {
                      setRecoveryMessage({ type: 'error', text: 'Erro de conexão.' });
                    } finally {
                      setIsRecovering(false);
                    }
                  }}
                  disabled={isRecovering}
                  className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isRecovering ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Enviar Link'}
                </button>

                <button 
                  onClick={() => setStep('auth')}
                  className="w-full text-sm text-zinc-500 font-medium hover:underline"
                >
                  Voltar para o Login
                </button>
              </div>
            </motion.div>
          )}

          {step === 'auth' && (
            <motion.div 
              key="auth"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8 py-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-extrabold tracking-tight">
                  {authMode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
                </h2>
                <p className="text-zinc-500">Proteja seu relacionamento com sabedoria.</p>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-4">
                {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-100 dark:border-red-900/30">{error}</div>}
                
                {authMode === 'signup' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase ml-1">Nome Completo</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                      <input 
                        type="text" 
                        value={authData.name}
                        onChange={e => setAuthData({ ...authData, name: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-indigo-500/20 outline-none text-zinc-900 dark:text-zinc-100"
                        placeholder="Seu nome"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase ml-1">E-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input 
                      type="email" 
                      value={authData.email}
                      onChange={e => setAuthData({ ...authData, email: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-indigo-500/20 outline-none text-zinc-900 dark:text-zinc-100"
                      placeholder="seu@email.com"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center ml-1">
                    <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">Senha</label>
                    {authMode === 'login' && (
                      <button 
                        onClick={() => {
                          setStep('forgot-password');
                          setRecoveryMessage(null);
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:underline"
                      >
                        Esqueceu a senha?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={authData.password}
                      onChange={e => setAuthData({ ...authData, password: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 pl-12 pr-12 focus:ring-2 focus:ring-indigo-500/20 outline-none text-zinc-900 dark:text-zinc-100"
                      placeholder="••••••••"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase ml-1">Sexo</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Homem', 'Mulher'].map(g => (
                        <button
                          key={g}
                          onClick={() => setAuthData({ ...authData, gender: g as any })}
                          className={cn(
                            "py-3 rounded-xl border text-sm font-medium transition-all",
                            authData.gender === g ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                          )}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  onClick={handleAuth}
                  disabled={isAuthLoading}
                  className="w-full bg-indigo-600 dark:bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 dark:hover:bg-indigo-700 transition-colors mt-4 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isAuthLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : (authMode === 'login' ? 'Entrar' : 'Criar Conta')}
                </button>

                <button 
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'signup' : 'login');
                    setError('');
                  }}
                  disabled={isAuthLoading}
                  className="w-full text-sm text-indigo-600 font-medium hover:underline disabled:opacity-50"
                >
                  {authMode === 'login' ? 'Não tem conta? Cadastre-se' : 'Já tem conta? Faça login'}
                </button>
              </div>
            </motion.div>
          )}

          {step === 'quiz' && (
            <motion.div 
              key="quiz"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8 py-8"
            >
              {!showQuizResult ? (
                <>
                  <div className="space-y-4">
                    <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Sua Linguagem do Amor</h2>
                    <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 flex gap-3 items-start">
                      <Info className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <p className="text-sm text-indigo-900 dark:text-indigo-300 leading-relaxed">
                        Identificar como você recebe amor é o primeiro passo para uma blindagem eficaz. Responda com sinceridade.
                      </p>
                    </div>
                    <div className="h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-indigo-600 dark:bg-indigo-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${((quizIndex + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3">
                    {QUIZ_QUESTIONS[quizIndex].options.map((option, i) => (
                      <button
                        key={i}
                        onClick={() => handleQuizAnswer(option.language)}
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl text-left hover:border-indigo-600 dark:hover:border-indigo-500 hover:shadow-md transition-all group"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-lg font-medium text-zinc-800 dark:text-zinc-200">{option.text}</p>
                          <ChevronRight className="w-5 h-5 text-zinc-300 dark:text-zinc-600 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="text-center space-y-4">
                    <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto">
                      <Heart className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">Resultado do Quiz</h2>
                    <p className="text-zinc-500 dark:text-zinc-400">Descobrimos sua forma principal de se conectar!</p>
                  </div>

                  <div className="bg-white dark:bg-zinc-900 p-8 rounded-[32px] border border-zinc-200 dark:border-zinc-800 shadow-xl space-y-6">
                    <div className="space-y-2">
                      <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Linguagem Primária</span>
                      <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                        {LOVE_LANGUAGES_INFO[profile?.loveLanguage as LoveLanguage]?.title}
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {LOVE_LANGUAGES_INFO[profile?.loveLanguage as LoveLanguage]?.description}
                      </p>
                    </div>

                    <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

                    <div className="space-y-2">
                      <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest">Linguagem Secundária</span>
                      <h4 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                        {LOVE_LANGUAGES_INFO[profile?.secondaryLoveLanguage as LoveLanguage]?.title}
                      </h4>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {LOVE_LANGUAGES_INFO[profile?.secondaryLoveLanguage as LoveLanguage]?.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-3xl border border-indigo-100 dark:border-indigo-900/30 space-y-4">
                    <h4 className="font-bold text-indigo-900 dark:text-indigo-100 flex items-center gap-2">
                      <Sparkles className="w-5 h-5" /> O que são as Linguagens do Amor?
                    </h4>
                    <p className="text-sm text-indigo-800 dark:text-indigo-300 leading-relaxed">
                      As linguagens do amor são as diferentes formas como cada pessoa expressa e prefere receber afeto. Entender a sua e a do seu parceiro é como aprender um novo idioma: facilita a comunicação emocional e evita que o 'tanque de amor' fique vazio.
                    </p>
                  </div>

                  <button 
                    onClick={handleFinishQuizResult}
                    className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 dark:shadow-none"
                  >
                    Começar Blindagem
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}

          {step === 'lobby' && (
            <motion.div 
              key="lobby"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8 py-8"
            >
              <div className="space-y-2">
                <h2 className="text-3xl font-bold">Conectar ao Parceiro</h2>
                <p className="text-zinc-500">O aplicativo funciona melhor em conjunto.</p>
              </div>

              {error && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">{error}</div>}
              
              <div className="grid gap-4">
                <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
                  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-zinc-900 dark:text-zinc-100">Criar Nova Sala</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Gere um código e envie para seu parceiro.</p>
                  </div>
                  <button 
                    onClick={createRoom}
                    disabled={isRoomActionLoading}
                    className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isRoomActionLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Gerar Código'}
                  </button>
                </div>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-200 dark:border-zinc-800"></div></div>
                  <div className="relative flex justify-center text-xs uppercase tracking-widest text-zinc-400 font-bold"><span className="bg-zinc-50 dark:bg-zinc-950 px-4">Ou</span></div>
                </div>

                <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
                  <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
                    <LinkIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-zinc-900 dark:text-zinc-100">Entrar em Sala</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Insira o código que seu parceiro criou.</p>
                  </div>
                  <input 
                    type="text" 
                    placeholder="CÓDIGO"
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 uppercase font-black tracking-widest text-center text-2xl text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500/20"
                    onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  />
                  <button 
                    onClick={() => joinRoom(roomId)}
                    disabled={isRoomActionLoading}
                    className="w-full border-2 border-indigo-600 dark:border-zinc-700 text-indigo-600 dark:text-zinc-100 py-4 rounded-2xl font-bold hover:bg-indigo-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isRoomActionLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Conectar Agora'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 'dashboard' && profile && (
            !coupleState ? (
              <motion.div 
                key="loading-dashboard"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 space-y-4"
              >
                <RefreshCw className="w-10 h-10 animate-spin text-indigo-600" />
                <div className="text-center space-y-4">
                  <div className="space-y-1">
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">Sincronizando Painel</p>
                    <p className="text-xs text-zinc-500">Aguardando conexão com o servidor...</p>
                  </div>
                  <button 
                    onClick={() => {
                      if (roomId) emitSocket('join-room', roomId);
                      else setStep('lobby');
                    }}
                    className="px-6 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-full text-[10px] font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Tentar Novamente
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-8 py-4"
              >
                {/* Smart Reminders Section */}
                <AnimatePresence>
                  {reminders.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between px-2">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500">Radar de Atenção</h3>
                        <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-full">
                          {reminders.length} Alerta{reminders.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar snap-x">
                        {reminders.map((reminder) => (
                          <motion.button
                            key={reminder.id}
                            onClick={reminder.action}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={cn(
                              "flex-shrink-0 w-[280px] p-4 rounded-3xl border shadow-sm snap-start text-left transition-all",
                              reminder.type === 'warning' ? "bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/30" :
                              reminder.type === 'success' ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/30" :
                              reminder.type === 'action' ? "bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-900/30" :
                              "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-900/30"
                            )}
                          >
                            <div className="flex gap-3 items-start">
                              <div className={cn(
                                "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0",
                                reminder.type === 'warning' ? "bg-rose-500 text-white" :
                                reminder.type === 'success' ? "bg-emerald-500 text-white" :
                                reminder.type === 'action' ? "bg-amber-500 text-white" :
                                "bg-indigo-600 text-white"
                              )}>
                                <reminder.icon className="w-5 h-5" />
                              </div>
                              <div className="space-y-1">
                                <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 leading-tight">{reminder.title}</h4>
                                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">{reminder.description}</p>
                              </div>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 1. Header Card (Perfil e Linguagens - Movido para o topo) */}
                <section id="profile-header" className="bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-6">
                  <div className="flex justify-between items-center">
                    <div className="flex -space-x-3">
                      <div className="w-12 h-12 bg-indigo-600 rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center text-white font-bold">
                        {profile.name[0]}
                      </div>
                      {partner ? (
                        <div className="w-12 h-12 bg-indigo-500 dark:bg-zinc-800 rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center text-white font-bold">
                          {partner.name[0]}
                        </div>
                      ) : (
                        <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-full border-2 border-white dark:border-zinc-900 border-dashed flex items-center justify-center text-zinc-400">
                          ?
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(roomId);
                          alert('Código copiado!');
                        }}
                        className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-xs font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-400 flex items-center gap-2"
                      >
                        {roomId} <Copy className="w-3 h-3" />
                      </button>
                      {!notificationsEnabled && 'Notification' in window && (
                        <button 
                          onClick={requestNotificationPermission}
                          className="p-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 transition-colors"
                          title="Ativar Notificações"
                        >
                          <Bell className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                      {partner ? `${profile.name} & ${partner.name}` : `${profile.name} & ...`}
                    </h3>
                    <div className="flex flex-wrap gap-4">
                      <div className="flex flex-col gap-1">
                        <p className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Sua Linguagem</p>
                        <div className="flex gap-1">
                          <span className="text-[10px] bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-1 rounded-md font-bold uppercase tracking-widest">
                            {profile.loveLanguage}
                          </span>
                          {profile.secondaryLoveLanguage && (
                            <span className="text-[10px] bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-2 py-1 rounded-md font-bold uppercase tracking-widest">
                              {profile.secondaryLoveLanguage}
                            </span>
                          )}
                        </div>
                      </div>
                      {partner && (
                        <div className="flex flex-col gap-1">
                          <p className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Linguagem de {partner.name}</p>
                          <div className="flex gap-1">
                            <span className="text-[10px] bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-md font-bold uppercase tracking-widest">
                              {partner.loveLanguage}
                            </span>
                            {partner.secondaryLoveLanguage && (
                              <span className="text-[10px] bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 px-2 py-1 rounded-md font-bold uppercase tracking-widest">
                                {partner.secondaryLoveLanguage}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {!partner && (
                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/30 rounded-2xl text-xs text-amber-800 dark:text-amber-400 flex items-center gap-3">
                      <Info className="w-5 h-5 shrink-0" />
                      Compartilhe o código com seu parceiro para começar a blindagem.
                    </div>
                  )}
                </section>

                {/* 2. Radar de Clima (Status Atual) */}
                <section className={cn("p-4 rounded-3xl border transition-all duration-500", climate.bg, climate.color.replace('text', 'border'), "dark:bg-zinc-900 dark:border-zinc-800")}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm bg-white dark:bg-zinc-800")}>
                        <climate.icon className={cn("w-6 h-6", climate.color)} />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Radar de Clima</p>
                        <h4 className="font-bold text-lg text-zinc-900 dark:text-zinc-100">{climate.label}</h4>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Pressão</p>
                      <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">{climate.pressure}%</p>
                    </div>
                  </div>
                  {climate.warning && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-4 p-3 bg-white/50 dark:bg-zinc-800/50 rounded-xl border border-white/20 dark:border-zinc-700/30 flex items-center gap-3 text-xs font-bold text-zinc-700 dark:text-zinc-300"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      {climate.warning}
                    </motion.div>
                  )}
                  <div className="mt-4 flex gap-2">
                    <button 
                      onClick={() => emitSocket('toggle-meekness', { roomId, userId: profile.id, active: true })}
                      className="flex-1 bg-indigo-600 dark:bg-zinc-800 text-white py-3 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-700 dark:hover:bg-zinc-700 transition-colors"
                    >
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      Ativar Protocolo de Mansidão
                    </button>
                  </div>
                </section>

                {/* Jardim da Blindagem e Milhas do Amor */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Jardim */}
                  <section className="bg-white dark:bg-zinc-900 p-5 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 flex flex-col items-center text-center space-y-3">
                    <div className="space-y-1">
                      <p className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Jardim da Blindagem</p>
                      <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{garden.label}</h4>
                    </div>
                    <div className={cn("w-20 h-20 rounded-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 border-4 border-white dark:border-zinc-900 shadow-inner", garden.color.replace('text', 'bg').replace('500', '50').replace('600', '50'))}>
                      <garden.icon className={cn("w-10 h-10", garden.color)} />
                    </div>
                    <div className="w-full space-y-1">
                      <div className="flex justify-between text-[8px] font-bold uppercase tracking-widest text-zinc-400">
                        <span>Crescimento</span>
                        <span>{totalTasksCompleted} Missões</span>
                      </div>
                      <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-emerald-500"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (totalTasksCompleted / 40) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </section>

                  {/* Milhas do Amor */}
                  <section className="bg-white dark:bg-zinc-900 p-5 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
                    <div className="space-y-1">
                      <p className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Milhas do Amor</p>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-lg flex items-center justify-center">
                          <Coins className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <span className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                          {(coupleState && profile) ? (coupleState.users[profile.id]?.loveCoins || 0) : (profile?.loveCoins || 0)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-3 mt-4">
                      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-tight">Troque suas moedas por recompensas com seu parceiro.</p>
                      <button 
                        onClick={() => setShowRewards(true)}
                        className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 relative"
                      >
                        <Gift className="w-3 h-3" /> Ver Recompensas
                        {coupleState?.redeemedRewards && coupleState.redeemedRewards.filter(r => r.status === 'pending').length > 0 && (
                          <span className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white text-[8px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-zinc-900 animate-bounce">
                            {coupleState.redeemedRewards.filter(r => r.status === 'pending').length}
                          </span>
                        )}
                      </button>
                    </div>
                  </section>
                </div>

                {/* 2. Daily State Tracker (Input Diário - Movido para o início) */}
                <section id="mood-tracker" className="bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-8">
                  <div className="flex justify-between items-center">
                    <div className="space-y-1">
                      <h3 className="font-bold text-lg tracking-tight text-zinc-900 dark:text-zinc-100">Como você está hoje?</h3>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">Sua resposta ajuda a IA a personalizar as missões.</p>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1.5 rounded-full">
                      <Sparkles className="w-3 h-3" /> IA Sincronizada
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em]">Humor Atual</label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                      {MOODS.map((mood) => {
                        const isSelected = currentProfile?.mood === mood.id;
                        const Icon = mood.icon;
                        return (
                          <button
                            key={mood.id}
                            onClick={() => emitSocket('update-state', { 
                              roomId, 
                              userId: profile.id, 
                              mood: mood.id, 
                              energy: currentProfile?.energy || 3, 
                              cyclePhase: currentProfile?.cyclePhase || "" 
                            })}
                            className={cn(
                              "flex flex-col items-center gap-1.5 p-2 rounded-2xl border transition-all group",
                              isSelected 
                                ? cn(mood.bg, mood.border, "shadow-sm scale-105 dark:bg-zinc-800 dark:border-zinc-700") 
                                : "bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 hover:border-zinc-200 dark:hover:border-zinc-700"
                            )}
                          >
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                              isSelected ? "bg-white dark:bg-zinc-700 shadow-sm" : "bg-zinc-50 dark:bg-zinc-800 group-hover:bg-zinc-100 dark:group-hover:bg-zinc-700"
                            )}>
                              <Icon className={cn("w-5 h-5", isSelected ? mood.color : "text-zinc-400 dark:text-zinc-500")} />
                            </div>
                            <span className={cn(
                              "text-[10px] font-bold",
                              isSelected ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500"
                            )}>
                              {mood.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em]">Nível de Energia</label>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {currentProfile?.energy === 1 && "Exausta"}
                        {currentProfile?.energy === 2 && "Baixa"}
                        {currentProfile?.energy === 3 && "Normal"}
                        {currentProfile?.energy === 4 && "Alta"}
                        {currentProfile?.energy === 5 && "No Topo!"}
                      </span>
                    </div>
                    <div className="relative pt-2 pb-6">
                      <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-rose-400 via-indigo-500 to-emerald-400"
                          initial={false}
                          animate={{ width: `${((currentProfile?.energy || 3) - 1) * 25}%` }}
                        />
                      </div>
                      <div className="relative flex justify-between items-center">
                        {[1, 2, 3, 4, 5].map((num) => {
                          const isSelected = (currentProfile?.energy || 3) === num;
                          return (
                            <button
                              key={num}
                              onClick={() => emitSocket('update-state', { 
                                roomId, 
                                userId: profile.id, 
                                mood: currentProfile?.mood || "", 
                                energy: num, 
                                cyclePhase: currentProfile?.cyclePhase || "" 
                              })}
                              className={cn(
                                "w-10 h-10 rounded-full flex items-center justify-center transition-all z-10",
                                isSelected 
                                  ? "bg-white dark:bg-zinc-700 border-4 border-indigo-600 shadow-lg scale-125" 
                                  : "bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                              )}
                            >
                              {num === 1 && <BatteryLow className={cn("w-4 h-4", isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500")} />}
                              {num === 2 && <BatteryMedium className={cn("w-4 h-4", isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500")} />}
                              {num === 3 && <Battery className={cn("w-4 h-4", isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500")} />}
                              {num === 4 && <BatteryFull className={cn("w-4 h-4", isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500")} />}
                              {num === 5 && <Zap className={cn("w-4 h-4", isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500")} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {profile?.gender === 'Mulher' && (
                    <div className="space-y-4 pt-2">
                      <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em]">Fase do Ciclo</label>
                      <div className="grid grid-cols-3 gap-3">
                        {["Normal", "TPM", "Menstruada"].map((phase) => (
                          <button
                            key={phase}
                            onClick={() => emitSocket('update-state', { 
                              roomId, 
                              userId: profile.id, 
                              mood: currentProfile?.mood || "", 
                              energy: currentProfile?.energy || 3, 
                              cyclePhase: phase 
                            })}
                            className={cn(
                              "py-3 rounded-2xl text-xs font-bold border transition-all flex items-center justify-center gap-2",
                              currentProfile?.cyclePhase === phase 
                                ? "bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 shadow-sm" 
                                : "bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-zinc-200 dark:hover:border-zinc-700"
                            )}
                          >
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              currentProfile?.cyclePhase === phase ? "bg-rose-500 animate-pulse" : "bg-zinc-200 dark:bg-zinc-700"
                            )} />
                            {phase}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {partner && (
                    <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800">
                      <div className="bg-zinc-50/50 dark:bg-zinc-800/30 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white dark:bg-zinc-700 shadow-sm border border-zinc-100 dark:border-zinc-600 flex items-center justify-center text-xl font-bold text-indigo-600 dark:text-indigo-400">
                          {partner.name[0]}
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Estado do Parceiro(a)</p>
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-zinc-900 dark:text-zinc-100 font-bold">
                              {partner.mood || "Não informado"}
                            </p>
                            <span className="text-zinc-300 dark:text-zinc-700">•</span>
                            <div className="flex items-center gap-1">
                              <Zap className="w-3 h-3 text-amber-500" />
                              <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">{partner.energy || 3}/5</span>
                            </div>
                            {partner.cyclePhase && partner.cyclePhase !== 'Normal' && (
                              <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-lg text-[9px] font-black uppercase tracking-tighter">
                                {partner.cyclePhase}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* 3. Minhas Missões Secretas (Ação Diária - Movido para cima) */}
                <section id="missions-section" className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-zinc-900 dark:text-zinc-100">Minhas Missões Secretas</h3>
                      <div className="px-2 py-0.5 bg-indigo-600 dark:bg-zinc-800 text-white text-[10px] rounded-full font-black uppercase tracking-tighter">Top Secret</div>
                      {isGeneratingMissions && <RefreshCw className="w-3 h-3 animate-spin text-indigo-500" />}
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={forceGenerateMissions}
                        disabled={isGeneratingMissions}
                        className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 uppercase tracking-widest disabled:opacity-50"
                      >
                        {isGeneratingMissions ? "Gerando..." : "Novas Missões"}
                      </button>
                      <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500">
                        {(currentProfile?.completedTasks?.length || 0)}/{myTasks.length}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100/50 dark:border-indigo-900/30 mb-4">
                    <p className="text-xs text-indigo-900 dark:text-indigo-300 leading-relaxed italic">
                      "O amor verdadeiro se manifesta nos pequenos gestos feitos em silêncio. Surpreenda seu parceiro sem que ele saiba que é uma missão."
                    </p>
                  </div>

                  <div className="grid gap-3">
                    {myTasks.length > 0 ? (
                      myTasks.map((task) => {
                        const isCompleted = currentProfile?.completedTasks?.includes(task.id);
                        return (
                          <div 
                            key={task.id}
                            onClick={() => {
                              if (profile && roomId) {
                                emitSocket('toggle-task', { roomId, userId: profile.id, taskId: task.id });
                              }
                            }}
                            className={cn(
                              "bg-white dark:bg-zinc-900 p-5 rounded-2xl border transition-all cursor-pointer flex items-start gap-4",
                              isCompleted 
                                ? "border-emerald-200 dark:border-emerald-900/30 bg-emerald-50/30 dark:bg-emerald-900/10 opacity-60" 
                                : "border-zinc-200 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-500 shadow-sm dark:shadow-none"
                            )}
                          >
                            <div className={cn(
                              "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors shrink-0 mt-0.5",
                              isCompleted ? "bg-emerald-500 border-emerald-500" : "border-zinc-200 dark:border-zinc-700"
                            )}>
                              {isCompleted && <CheckCircle2 className="w-4 h-4 text-white" />}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className={cn(
                                  "text-[9px] px-1.5 py-0.5 rounded-md font-black uppercase tracking-widest",
                                  task.category === 'Blindagem' ? "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400" : "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
                                )}>
                                  {task.category}
                                </span>
                                <h4 className={cn(
                                  "font-bold text-sm",
                                  isCompleted ? "text-zinc-400 dark:text-zinc-500 line-through" : "text-zinc-900 dark:text-zinc-100"
                                )}>{task.title}</h4>
                              </div>
                              <p className={cn(
                                "text-xs leading-relaxed",
                                isCompleted ? "text-zinc-400 dark:text-zinc-600" : "text-zinc-500 dark:text-zinc-400"
                              )}>{task.description}</p>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800">
                        <RefreshCw className={cn("w-8 h-8 mx-auto mb-4 text-zinc-300 dark:text-zinc-700", isGeneratingMissions && "animate-spin")} />
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium px-6">
                          {isGeneratingMissions 
                            ? "Gerando missões personalizadas baseadas em livros e psicologia..." 
                            : "Nenhuma missão disponível para hoje."}
                        </p>
                        {!isGeneratingMissions && (
                          <button 
                            onClick={forceGenerateMissions}
                            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-full text-xs font-bold uppercase tracking-widest hover:bg-indigo-700 transition-colors"
                          >
                            Gerar Missões Agora
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Partner Progress (Secret) */}
                  {partner && (
                    <div className="mt-8 p-6 bg-zinc-100/50 dark:bg-zinc-800/30 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-zinc-400 dark:text-zinc-500" />
                          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">Progresso de {partner.name}</span>
                        </div>
                        <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">
                          {partner.completedTasks?.length || 0} missões concluídas
                        </span>
                      </div>
                      <div className="h-2 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, ((partner.completedTasks?.length || 0) / 6) * 100)}%` }}
                          className="h-full bg-zinc-400 dark:bg-zinc-600"
                        />
                      </div>
                      <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-3 italic text-center leading-relaxed">
                        As missões de {partner.name} são secretas para você, assim como as suas são para {partner.gender === 'Homem' ? 'ele' : 'ela'}. 
                        O objetivo é a mudança genuína, não o anúncio da tarefa.
                      </p>
                    </div>
                  )}
                </section>


              {/* Check-in Espiritual */}
              <section className="bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-6 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 dark:bg-indigo-900/20 rounded-full -mr-16 -mt-16 opacity-50" />
                
                <div className="flex justify-between items-center relative z-10">
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg tracking-tight text-zinc-900 dark:text-zinc-100">Check-in Espiritual</h3>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">Fortalecendo a base do casamento em Deus.</p>
                  </div>
                  <button 
                    onClick={forceGenerateSpiritual}
                    disabled={isGeneratingSpiritual}
                    className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 dark:shadow-none disabled:opacity-50"
                  >
                    {isGeneratingSpiritual ? <RefreshCw className="w-5 h-5 animate-spin" /> : <BookOpen className="w-5 h-5" />}
                  </button>
                </div>

                {!coupleState.spiritualCheckIn ? (
                  <div className="text-center py-10 space-y-4 relative z-10">
                    <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto">
                      <Sparkles className="w-8 h-8 text-indigo-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Nenhum check-in para hoje</p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">Clique no botão acima para gerar sua devocional diária.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 relative z-10">
                    <div className="bg-indigo-50/50 dark:bg-indigo-900/10 p-5 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 space-y-3">
                      <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                        <Quote className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Versículo do Dia</span>
                      </div>
                      <p className="text-sm font-serif italic text-zinc-800 dark:text-zinc-200 leading-relaxed">
                        {coupleState.spiritualCheckIn.verse}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Reflexão para o Casal</h4>
                      <div className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed space-y-3">
                        <Markdown>{coupleState.spiritualCheckIn.reflection}</Markdown>
                      </div>
                    </div>

                    <div className="p-5 bg-indigo-600 dark:bg-zinc-800 rounded-2xl text-white space-y-4 shadow-xl">
                      <div className="flex items-center gap-2 text-indigo-400">
                        <MessageSquare className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Pergunta para Reflexão</span>
                      </div>
                      <p className="text-sm font-bold leading-relaxed">
                        {coupleState.spiritualCheckIn.question}
                      </p>

                      <div className="space-y-3">
                        <div className="relative">
                          <textarea 
                            value={spiritualAnswer}
                            onChange={(e) => setSpiritualAnswer(e.target.value)}
                            placeholder="Sua resposta sincera..."
                            className="w-full bg-white/10 border border-white/10 rounded-xl p-3 text-xs text-white placeholder:text-white/30 focus:ring-1 focus:ring-indigo-500 transition-all min-h-[80px]"
                          />
                          <button 
                            onClick={() => {
                              if (!spiritualAnswer.trim()) return;
                              emitSocket('answer-spiritual-checkin', { roomId, userId: profile.id, answer: spiritualAnswer });
                              setSpiritualAnswer('');
                            }}
                            className="absolute bottom-2 right-2 bg-white text-zinc-900 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-colors"
                          >
                            Responder
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 pt-2">
                          {Object.entries(coupleState.spiritualCheckIn.answers || {}).map(([uid, ans]) => {
                            const u = coupleState.users[uid];
                            const isMe = uid === profile.id;
                            return (
                              <div key={uid} className={cn(
                                "p-3 rounded-xl border text-xs",
                                isMe ? "bg-white/5 border-white/10" : "bg-indigo-500/20 border-indigo-500/30"
                              )}>
                                <div className="flex justify-between items-center mb-1">
                                  <span className="font-black uppercase tracking-tighter text-[9px] opacity-50">
                                    {u?.name || "Parceiro"}
                                  </span>
                                  {isMe && <span className="text-[8px] bg-white/10 px-1.5 py-0.5 rounded uppercase font-bold">Você</span>}
                                </div>
                                <p className="italic opacity-90 leading-relaxed">"{ans}"</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Mural de Honra e Gratidão */}
              <section className="bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-6">
                <div className="flex justify-between items-center">
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg tracking-tight text-zinc-900 dark:text-zinc-100">Mural de Honra</h3>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">Honre seu parceiro(a) publicamente aqui.</p>
                  </div>
                  <div className="w-10 h-10 bg-amber-50 dark:bg-amber-900/30 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <textarea 
                      value={gratitudeContent}
                      onChange={(e) => setGratitudeContent(e.target.value)}
                      placeholder="Hoje eu honro meu parceiro(a) por..."
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-2xl p-4 text-sm min-h-[100px] focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-zinc-900 dark:text-zinc-100"
                    />
                    <button 
                      onClick={() => {
                        if (!gratitudeContent.trim()) return;
                        emitSocket('post-gratitude', { roomId, userId: profile.id, content: gratitudeContent });
                        setGratitudeContent('');
                      }}
                      className="absolute bottom-3 right-3 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                      Postar Honra
                    </button>
                  </div>

                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {(() => {
                      const timeline = [
                        ...(coupleState.gratitudeNotes || []).map(n => ({ ...n, type: 'gratitude' as const })),
                        ...(coupleState.redeemedRewards || []).filter(r => r.status === 'pending').map(r => ({ ...r, type: 'reward' as const }))
                      ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

                      if (timeline.length === 0) {
                        return (
                          <div className="text-center py-8 space-y-2">
                            <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto text-zinc-300">
                              <Heart className="w-6 h-6" />
                            </div>
                            <p className="text-xs text-zinc-400">Nenhuma atividade ainda. Comece honrando seu parceiro!</p>
                          </div>
                        );
                      }

                      return timeline.map((item) => {
                        if (item.type === 'gratitude') {
                          const note = item as any;
                          return (
                            <motion.div 
                              key={note.id}
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className={cn(
                                "p-6 rounded-[32px] border relative overflow-hidden group transition-all duration-500",
                                note.userId === profile.id 
                                  ? "bg-indigo-50/50 dark:bg-indigo-900/10 border-indigo-100 dark:border-indigo-900/30 ml-8" 
                                  : "bg-amber-50/50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/30 mr-8"
                              )}
                            >
                              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Quote className="w-12 h-12" />
                              </div>
                              
                              <div className="flex items-center gap-3 mb-4">
                                <div className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black text-white",
                                  note.userId === profile.id ? "bg-indigo-500" : "bg-amber-500"
                                )}>
                                  {coupleState.users[note.userId]?.name[0]}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                                    {coupleState.users[note.userId]?.name}
                                  </span>
                                  <span className="text-[8px] text-zinc-400">Honra Pública</span>
                                </div>
                              </div>

                              <p className="text-lg font-serif italic text-zinc-800 dark:text-zinc-200 leading-relaxed relative z-10">
                                "{note.content}"
                              </p>
                              
                              <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/50 flex justify-between items-center">
                                <div className="flex gap-1">
                                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
                                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
                                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
                                </div>
                                <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">
                                  {new Date(note.timestamp).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                            </motion.div>
                          );
                        } else {
                          const reward = item as any;
                          const isMine = reward.userId === profile.id;
                          return (
                            <motion.div 
                              key={reward.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={cn(
                                "p-4 rounded-2xl border-2 border-dashed flex items-center gap-4 mx-4",
                                isMine ? "bg-indigo-50/20 border-indigo-100 dark:border-indigo-900/20" : "bg-emerald-50/20 border-emerald-100 dark:border-emerald-900/20"
                              )}
                            >
                              <div className={cn(
                                "w-10 h-10 rounded-xl flex items-center justify-center shadow-sm",
                                isMine ? "bg-indigo-600 text-white" : "bg-emerald-500 text-white"
                              )}>
                                <Gift className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <p className="text-[10px] font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-tight">
                                  {isMine ? "Você resgatou um cupom!" : `${coupleState.users[reward.userId]?.name} resgatou um cupom!`}
                                </p>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                  Recompensa: <span className="font-bold text-indigo-600 dark:text-indigo-400">{reward.title}</span>
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400">Pendente</span>
                              </div>
                            </motion.div>
                          );
                        }
                      });
                    })()}
                  </div>
                </div>
              </section>


              {/* Connection Progress */}
              <section className="bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Nível de Conexão</h3>
                  <Sparkles className="w-4 h-4 text-amber-500" />
                </div>
                
                <div className="space-y-6">
                  <div className="relative h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((connectionProgress / totalPossibleTasks) * 100, 100)}%` }}
                      className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 to-purple-500"
                    />
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    <span>Início da Blindagem</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{Math.round(Math.min((connectionProgress / totalPossibleTasks) * 100, 100))}% Blindado</span>
                    <span>Blindagem Total</span>
                  </div>

                  {/* Connection Quiz Button */}
                  <button 
                    onClick={startConnectionQuiz}
                    disabled={isQuizLoading}
                    className="w-full py-4 bg-indigo-600 dark:bg-indigo-600 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-indigo-700 dark:hover:bg-indigo-700 transition-all shadow-lg shadow-zinc-200 dark:shadow-none disabled:opacity-50"
                  >
                    {isQuizLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
                    Avaliar Conexão do Casal
                  </button>
                </div>
              </section>

              {/* Quiz Results Display */}
              {coupleState?.connectionQuizResults && Object.keys(coupleState.connectionQuizResults).length > 0 && (
                <section className="bg-white dark:bg-zinc-900 p-6 rounded-3xl shadow-sm border border-zinc-200 dark:border-zinc-800 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-sm text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Diagnóstico de Conexão</h3>
                    <Info className="w-4 h-4 text-zinc-400 dark:text-zinc-500" />
                  </div>

                  <div className="space-y-4">
                    {Object.entries(
                      Object.values(coupleState.connectionQuizResults).reduce((acc: Record<string, number[]>, res) => {
                        Object.entries(res.scores).forEach(([cat, score]) => {
                          if (!acc[cat]) acc[cat] = [];
                          acc[cat].push(score);
                        });
                        return acc;
                      }, {})
                    ).map(([category, scores]) => {
                      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
                      const percentage = (avg / 4) * 100;
                      return (
                        <div key={category} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{category}</span>
                            <span className={cn(
                              "text-[10px] font-black px-2 py-0.5 rounded-full",
                              percentage > 75 ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" : 
                              percentage > 50 ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400" : "bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400"
                            )}>
                              {Math.round(percentage)}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${percentage}%` }}
                              className={cn(
                                "h-full rounded-full",
                                percentage > 75 ? "bg-emerald-500" : 
                                percentage > 50 ? "bg-amber-500" : "bg-rose-500"
                              )}
                            />
                          </div>
                          {percentage < 60 && (
                            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 italic">
                              {category === 'Comunicação' && "Dica: Pratiquem a escuta ativa sem interrupções."}
                              {category === 'Intimidade' && "Dica: Priorizem pequenos toques físicos ao longo do dia."}
                              {category === 'Valores e Espiritualidade' && "Dica: Conversem sobre seus sonhos e oração conjunta."}
                              {category === 'Tempo e Lazer' && "Dica: Reservem 15 min de atenção plena hoje."}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}



              {/* AI Button */}
              <button 
                onClick={() => setStep('ai')}
                className="w-full bg-indigo-600 dark:bg-indigo-600 text-white p-6 rounded-3xl flex items-center justify-between group relative overflow-hidden shadow-xl dark:shadow-none"
              >
                <div className="relative z-10 text-left">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    Instrução IA <Sparkles className="w-5 h-5 text-amber-400" />
                  </h3>
                  <p className="text-zinc-400 dark:text-indigo-200 text-xs">Conselhos personalizados para o casal.</p>
                </div>
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform relative z-10" />
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full -mr-16 -mt-16 blur-3xl" />
              </button>
            </motion.div>
          )
        )}

          {step === 'ai' && (
            <motion.div 
              key="ai"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6 py-4"
            >
              <button 
                onClick={() => setStep('dashboard')}
                className="flex items-center gap-2 text-sm font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                <ArrowRight className="w-4 h-4 rotate-180" /> Voltar
              </button>

              <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-6 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center">
                    <Shield className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-zinc-900 dark:text-zinc-100">Instrução Personalizada</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Análise clínica e espiritual para você</p>
                  </div>
                </div>

                <div className="min-h-[200px] flex flex-col justify-center gap-6">
                  {/* Context Input */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Contexto Atual (Opcional)</label>
                    <textarea 
                      id="context-textarea"
                      placeholder="Ex: Estamos passando por uma fase de muito trabalho, ou Tivemos uma discussão sobre finanças..."
                      value={localContext}
                      onChange={(e) => {
                        setLocalContext(e.target.value);
                        emitSocket('update-context', { roomId, context: e.target.value });
                      }}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500/20 outline-none min-h-[100px] resize-none text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                    />
                    <p className="text-[10px] text-zinc-400 dark:text-zinc-500 italic">Este contexto ajuda a IA a ser mais precisa. Ambos podem ver e editar isso.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Suas Notas Privadas (Opcional)</label>
                    <textarea 
                      id="notes-textarea"
                      placeholder="Notas que só você e a IA verão..."
                      value={localNotes}
                      onChange={(e) => {
                        setLocalNotes(e.target.value);
                        emitSocket('update-notes', { roomId, userId: profile.id, notes: e.target.value });
                      }}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500/20 outline-none min-h-[80px] resize-none text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                    />
                    <p className="text-[10px] text-zinc-400 dark:text-zinc-500 italic">Seu parceiro NÃO tem acesso a estas notas.</p>
                  </div>

                  <div className="h-px bg-zinc-100 dark:bg-zinc-800 my-2" />

                  {aiAdvice ? (
                    <div className="prose prose-zinc dark:prose-invert prose-sm leading-relaxed text-zinc-700 dark:text-zinc-300 bg-indigo-50/30 dark:bg-indigo-900/10 p-6 rounded-3xl border border-indigo-100/50 dark:border-indigo-900/30">
                      <Markdown>{aiAdvice}</Markdown>
                    </div>
                  ) : (
                    <div className="text-center py-8 space-y-4">
                      <MessageCircle className="w-12 h-12 text-zinc-100 dark:text-zinc-800 mx-auto" />
                      <p className="text-sm text-zinc-400 dark:text-zinc-500 italic px-8">
                        Clique abaixo para gerar uma instrução baseada em neurociência e princípios cristãos, focada em como você pode agir para blindar seu relacionamento.
                      </p>
                    </div>
                  )}
                </div>

                <button 
                  onClick={handleGetAdvice}
                  disabled={isAiLoading || !partner}
                  className="w-full bg-indigo-600 text-white py-4 rounded-2xl flex items-center justify-center gap-2 font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                  {isAiLoading ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : (
                    <>Gerar Instrução <Sparkles className="w-4 h-4" /></>
                  )}
                </button>
                {!partner && <p className="text-[10px] text-center text-red-500 font-black uppercase tracking-widest">Aguardando parceiro conectar...</p>}
              </div>
            </motion.div>
          )}
          {step === 'connectionQuiz' && (
            <motion.div 
              key="connectionQuiz"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8 py-8"
            >
              <div className="space-y-2 text-center">
                <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Avaliação de Conexão</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Responda com sinceridade sobre o seu relacionamento hoje.</p>
              </div>

              <div className="bg-white dark:bg-zinc-900 p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100/50 dark:shadow-none border border-indigo-50 dark:border-zinc-800 space-y-8">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">
                      {(dynamicQuizQuestions.length > 0 ? dynamicQuizQuestions : CONNECTION_QUIZ_QUESTIONS)[connectionQuizIndex].category}
                    </span>
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">
                      {connectionQuizIndex + 1} de {(dynamicQuizQuestions.length > 0 ? dynamicQuizQuestions : CONNECTION_QUIZ_QUESTIONS).length}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold leading-tight text-zinc-900 dark:text-zinc-100">
                    {(dynamicQuizQuestions.length > 0 ? dynamicQuizQuestions : CONNECTION_QUIZ_QUESTIONS)[connectionQuizIndex].question}
                  </h3>
                </div>

                <div className="grid gap-3">
                  {isQuizLoading ? (
                    <div className="text-center py-12 space-y-4">
                      <RefreshCw className="w-8 h-8 mx-auto text-indigo-500 animate-spin" />
                      <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">IA gerando perguntas personalizadas baseadas no seu estado atual...</p>
                    </div>
                  ) : (
                    (dynamicQuizQuestions.length > 0 ? dynamicQuizQuestions : CONNECTION_QUIZ_QUESTIONS)[connectionQuizIndex].options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleConnectionQuizAnswer(option.score)}
                        className="w-full text-left p-5 rounded-2xl border border-zinc-100 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-500 hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-all group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 dark:text-zinc-500 group-hover:bg-white dark:group-hover:bg-zinc-700 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {String.fromCharCode(65 + idx)}
                          </div>
                          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-zinc-900 dark:group-hover:text-zinc-100">{option.text}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <button 
                onClick={() => setStep('dashboard')}
                className="w-full py-4 text-zinc-400 dark:text-zinc-500 font-bold text-sm hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
              >
                Cancelar Avaliação
              </button>
            </motion.div>
          )}

          {!['auth', 'quiz', 'lobby', 'dashboard', 'ai', 'connectionQuiz', 'forgot-password'].includes(step) && (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <p className="text-zinc-500">Algo deu errado. Redirecionando...</p>
              <button 
                onClick={() => setStep('auth')}
                className="px-6 py-2 bg-indigo-600 text-white rounded-full font-bold"
              >
                Voltar ao Início
              </button>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Nav */}
      {profile && step !== 'auth' && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-lg border-t border-zinc-200 dark:border-zinc-800 p-4 flex justify-around items-center z-50">
          <button 
            onClick={() => setStep('dashboard')}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors",
              step === 'dashboard' ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300"
            )}
          >
            <Users className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Painel</span>
          </button>
          <button 
            onClick={() => setStep('ai')}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors",
              step === 'ai' ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300"
            )}
          >
            <Sparkles className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-widest">IA</span>
          </button>
          <button 
            onClick={() => setStep('lobby')}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors",
              step === 'lobby' ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300"
            )}
          >
            <LinkIcon className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Sala</span>
          </button>
        </nav>
      )}
      {/* Protocolo de Mansidão Overlay */}
      <AnimatePresence>
        {coupleState?.isMeeknessModeActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-zinc-950/95 backdrop-blur-md flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-[40px] p-8 space-y-8 text-center shadow-2xl border border-zinc-100 dark:border-zinc-800"
            >
              <div className="w-20 h-20 bg-rose-50 dark:bg-rose-900/30 rounded-3xl flex items-center justify-center mx-auto text-rose-500 animate-pulse">
                <ShieldAlert className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-black text-zinc-900 dark:text-zinc-100 uppercase tracking-tight">Protocolo de Mansidão Ativado</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {coupleState.meeknessModeStarterId === profile?.id 
                    ? "Você pediu uma pausa. Vamos respirar." 
                    : "Seu parceiro(a) pediu uma pausa. Vamos respeitar este tempo."}
                </p>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-700 space-y-4 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-rose-500/20">
                  <motion.div 
                    className="h-full bg-rose-500"
                    initial={{ width: "100%" }}
                    animate={{ width: `${(meeknessTimer / 60) * 100}%` }}
                    transition={{ duration: 1, ease: "linear" }}
                  />
                </div>
                <div className="flex items-center justify-center gap-2 text-rose-500">
                  <Quote className="w-4 h-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest font-mono">Hardware Intervention v1.0</span>
                </div>
                <p className="text-lg font-serif italic text-zinc-800 dark:text-zinc-200 leading-relaxed">
                  "A resposta branda desvia o furor, mas a palavra dura suscita a ira."
                </p>
                <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">— Provérbios 15:1</p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-col items-center gap-2">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="58"
                        stroke="currentColor"
                        strokeWidth="2"
                        fill="transparent"
                        className="text-zinc-100 dark:text-zinc-800"
                      />
                      <motion.circle
                        cx="64"
                        cy="64"
                        r="58"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeDasharray="364.4"
                        initial={{ strokeDashoffset: 0 }}
                        animate={{ strokeDashoffset: 364.4 - (364.4 * meeknessTimer) / 60 }}
                        fill="transparent"
                        className="text-rose-500"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="flex flex-col items-center">
                      <span className="text-4xl font-mono font-black text-zinc-900 dark:text-zinc-100">
                        {meeknessTimer.toString().padStart(2, '0')}
                      </span>
                      <span className="text-[8px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Segundos</span>
                    </div>
                  </div>
                  <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-mono">Cooling Down System</p>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Sugestão de Reaproximação</p>
                  <p className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-2xl text-sm font-bold text-indigo-700 dark:text-indigo-300 italic border border-indigo-100 dark:border-indigo-900/50">
                    "Eu não quero brigar com você, eu quero resolver isso com você. Podemos recomeçar com calma?"
                  </p>
                </div>

                {meeknessTimer === 0 && (
                  <button 
                    onClick={() => emitSocket('toggle-meekness', { roomId, userId: profile?.id, active: false })}
                    className="w-full bg-indigo-600 dark:bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-700 dark:hover:bg-indigo-700 transition-all shadow-xl shadow-zinc-200 dark:shadow-none"
                  >
                    Encerrar Protocolo e Recomeçar
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Rewards Overlay */}
      <AnimatePresence>
        {showRewards && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-[40px] p-8 space-y-6 shadow-2xl border border-zinc-100 dark:border-zinc-800 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Milhas do Amor</h3>
                  <div className="flex items-center gap-2 text-amber-600 font-bold">
                    <Coins className="w-4 h-4" />
                    <span>
                      {(coupleState && profile) ? (coupleState.users[profile.id]?.loveCoins || 0) : (profile?.loveCoins || 0)} Moedas
                    </span>
                  </div>
                </div>
                <button 
                  onClick={() => setShowRewards(false)}
                  className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-full text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid gap-4">
                {REWARDS.map(reward => (
                  <div key={reward.id} className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-100 dark:border-zinc-700 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center shadow-sm">
                        {React.createElement(({ Heart, Ticket, Coffee, Zap, CheckCircle2 }[reward.icon] as any || Gift), { className: "w-6 h-6 text-indigo-600" })}
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{reward.title}</h4>
                        <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-tight">{reward.description}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        const currentCoins = (coupleState && profile) ? (coupleState.users[profile.id]?.loveCoins || 0) : (profile?.loveCoins || 0);
                        if (currentCoins >= reward.cost) {
                          emitSocket('redeem-reward', { 
                            roomId, 
                            userId: profile?.id, 
                            rewardId: reward.id, 
                            title: reward.title, 
                            cost: reward.cost 
                          });
                          alert(`Recompensa "${reward.title}" resgatada! Veja em "Meus Cupons".`);
                        } else {
                          alert('Moedas insuficientes!');
                        }
                      }}
                      disabled={((coupleState && profile) ? (coupleState.users[profile.id]?.loveCoins || 0) : (profile?.loveCoins || 0)) < reward.cost}
                      className={cn(
                        "px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                        ((coupleState && profile) ? (coupleState.users[profile.id]?.loveCoins || 0) : (profile?.loveCoins || 0)) >= reward.cost 
                          ? "bg-amber-500 text-white hover:bg-amber-600" 
                          : "bg-zinc-200 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed"
                      )}
                    >
                      {reward.cost} <Coins className="w-3 h-3 inline ml-1" />
                    </button>
                  </div>
                ))}
              </div>
              
              <p className="text-[10px] text-center text-zinc-400 dark:text-zinc-500 italic">
                As recompensas devem ser honradas pelo parceiro na vida real.
              </p>

              {coupleState?.redeemedRewards && coupleState.redeemedRewards.filter(r => r.status === 'pending').length > 0 && (
                <div className="space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Cupons Ativos</h4>
                  <div className="space-y-2">
                    {coupleState.redeemedRewards.filter(r => r.status === 'pending').map(redeemed => {
                      const isMine = redeemed.userId === profile?.id;
                      return (
                        <div key={redeemed.id} className={cn(
                          "p-3 rounded-xl border flex items-center justify-between gap-3",
                          isMine ? "bg-indigo-50/50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-900/30" : "bg-emerald-50/50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/30"
                        )}>
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-bold text-zinc-900 dark:text-zinc-100">{redeemed.title}</p>
                            <p className="text-[8px] text-zinc-500 dark:text-zinc-400">
                              {isMine ? "Você resgatou" : `${coupleState.users[redeemed.userId]?.name} resgatou`} • {new Date(redeemed.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                          <button 
                            onClick={() => emitSocket('mark-reward-used', { roomId, rewardId: redeemed.id })}
                            className={cn(
                              "px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-widest transition-colors",
                              isMine ? "bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-200" : "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-200"
                            )}
                          >
                            Usar Cupom
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tutorial Overlay */}
      <AnimatePresence>
        {showTutorial && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-[40px] p-8 space-y-8 shadow-2xl border border-zinc-100 dark:border-zinc-800"
            >
              <div className="flex justify-between items-center">
                <div className="flex gap-1">
                  {TUTORIAL_STEPS.map((_, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "h-1 rounded-full transition-all duration-300",
                        i === tutorialIndex ? "w-8 bg-indigo-600" : "w-2 bg-zinc-200 dark:bg-zinc-800"
                      )}
                    />
                  ))}
                </div>
                <button 
                  onClick={handleFinishTutorial}
                  className="text-xs font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                >
                  Pular
                </button>
              </div>

              <div className="space-y-6 text-center">
                <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/30 rounded-3xl flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
                  {React.createElement(TUTORIAL_STEPS[tutorialIndex].icon, { className: "w-10 h-10" })}
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{TUTORIAL_STEPS[tutorialIndex].title}</h3>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {TUTORIAL_STEPS[tutorialIndex].description}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                {tutorialIndex > 0 && (
                  <button 
                    onClick={() => setTutorialIndex(tutorialIndex - 1)}
                    className="flex-1 py-4 rounded-2xl font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Anterior
                  </button>
                )}
                <button 
                  onClick={() => {
                    if (tutorialIndex < TUTORIAL_STEPS.length - 1) {
                      setTutorialIndex(tutorialIndex + 1);
                    } else {
                      handleFinishTutorial();
                    }
                  }}
                  className="flex-[2] py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none"
                >
                  {tutorialIndex === TUTORIAL_STEPS.length - 1 ? "Entendi!" : "Próximo"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
