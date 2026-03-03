import { GoogleGenAI, Type } from "@google/genai";
import { ConnectionQuizQuestion, SpiritualCheckIn } from "../types";

export async function generateSpiritualCheckIn(user1: string, user2: string, context: string, quizResults?: string): Promise<Partial<SpiritualCheckIn>> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompt = `
    Gere um "Check-in Espiritual" diário para um casal cristão.
    O conteúdo deve ser baseado em:
    1. Princípios Bíblicos Cristãos Evangélicos.
    2. O estado atual do casal (Humor, Energia, Contexto).
    3. Resultados do Diagnóstico de Conexão.

    PERFIL DO CASAL:
    Usuário 1: ${user1}
    Usuário 2: ${user2}
    Contexto Atual: ${context}
    Resultados do Diagnóstico: ${quizResults || "Nenhum diagnóstico recente."}

    REGRAS:
    - Selecione um versículo bíblico curto e impactante (informe a referência).
    - Escreva uma reflexão breve (máximo 3 parágrafos) que conecte o versículo à realidade do casal.
    - Gere UMA pergunta profunda para que ambos respondam individualmente durante o dia. A pergunta deve estimular a vulnerabilidade e o crescimento espiritual mútuo.
    - O tom deve ser pastoral, sábio e encorajador.

    Retorne APENAS um JSON no seguinte formato:
    {
      "verse": "Texto do versículo (Referência)",
      "reflection": "Texto da reflexão...",
      "question": "Texto da pergunta para o dia?"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Error generating spiritual check-in:", e);
    return {
      verse: "O amor é paciente, o amor é bondoso. (1 Coríntios 13:4)",
      reflection: "O amor verdadeiro não é apenas um sentimento, mas uma decisão diária de colocar o outro acima de si mesmo.",
      question: "Como posso demonstrar o amor de Cristo para você hoje de uma forma prática?"
    };
  }
}

export async function generateConnectionQuizQuestions(userProfile: string, partnerProfile: string, context: string): Promise<ConnectionQuizQuestion[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompt = `
    Gere 5 perguntas de múltipla escolha para um quiz de conexão de casal.
    As perguntas devem ser baseadas em:
    1. Psicologia moderna de relacionamentos (Gottman, etc).
    2. Princípios Cristãos Evangélicos (Casamento Blindado, Bíblia).
    3. O estado atual do casal (Humor, Energia, Contexto).

    CONTEXTO DO CASAL:
    Usuário: ${userProfile}
    Parceiro: ${partnerProfile}
    Contexto Geral: ${context}

    REGRAS:
    - Cada pergunta deve pertencer a uma destas categorias: "Comunicação", "Intimidade", "Valores e Espiritualidade", "Tempo e Lazer".
    - Cada pergunta deve ter 4 opções com pontuações de 1 a 4 (onde 4 é o estado ideal de conexão).
    - As perguntas devem ser profundas e realistas, não superficiais.
    - O tom deve ser sábio e encorajador.

    Retorne APENAS um JSON no seguinte formato:
    {
      "questions": [
        {
          "id": "q1",
          "category": "Categoria",
          "question": "Texto da pergunta?",
          "options": [
            { "text": "Opção 1", "score": 1 },
            { "text": "Opção 2", "score": 2 },
            { "text": "Opção 3", "score": 3 },
            { "text": "Opção 4", "score": 4 }
          ]
        }
      ]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const data = JSON.parse(response.text || "{}");
    return data.questions || [];
  } catch (e) {
    console.error("Error generating quiz questions:", e);
    return [];
  }
}

export async function getMarriageAdvice(userProfile: string, partnerProfile: string, relationshipContext: string, quizResults?: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompt = `
    Você é um especialista em relacionamentos com formação em Psiquiatria, Neurociência e Psicologia, integrando esses conhecimentos com uma cosmovisão Cristã Evangélica profunda. 
    Sua base inclui autores como Gary Chapman ("As 5 Linguagens do Amor"), Renato e Cristiane Cardoso ("Casamento Blindado"), e princípios bíblicos sobre família e união.

    CONTEXTO ATUAL DO RELACIONAMENTO (O que está acontecendo agora):
    ${relationshipContext || "Nenhum contexto adicional fornecido."}

    RESULTADOS DO DIAGNÓSTICO DE CONEXÃO RECENTE:
    ${quizResults || "Nenhum diagnóstico recente disponível."}

    PERFIL DO USUÁRIO QUE ESTÁ LENDO (VOCÊ DEVE FALAR DIRETAMENTE COM ESTA PESSOA):
    ${userProfile}

    PERFIL DO PARCEIRO(A) DESTA PESSOA:
    ${partnerProfile}
    
    Instruções:
    1. Analise a situação sob a ótica da neurociência (comportamento, dopamina, ocitocina) e psicologia, considerando o contexto atual, o estado emocional/físico relatado (Humor, Energia, Ciclo) e os resultados do diagnóstico de conexão.
    2. Aplique princípios cristãos evangélicos e ensinamentos de livros como "Casamento Blindado".
    3. Dê uma instrução prática, profunda e individual para quem está lendo. 
    4. Se quem lê é Mulher, fale sobre como ela pode blindar o marido e o lar, respeitando seu estado atual. Se é Homem, fale sobre como ele pode blindar a esposa e ser o líder espiritual/emocional, sendo sensível ao estado dela.
    5. Mantenha as missões em segredo: o objetivo é que a pessoa aja sem anunciar que é uma tarefa, gerando uma mudança genuína no ambiente.
    6. Mantenha um tom de autoridade médica/acadêmica, mas com a compaixão e sabedoria de um conselheiro cristão.
    7. Se houver desafios específicos no contexto, no estado emocional ou no diagnóstico de conexão, aborde-os com sabedoria e acolhimento.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Erro ao buscar conselho:", error);
    return "Desculpe, não consegui gerar um conselho agora. Lembre-se: o amor é uma decisão diária.";
  }
}

export async function generateDailyMissions(user1: string, user2: string, context: string, quizResults?: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompt = `
    Gere 6 missões secretas diárias para um casal (3 para o Homem, 3 para a Mulher).
    As missões devem ser baseadas em:
    1. Princípios de "Casamento Blindado" (Renato e Cristiane Cardoso).
    2. "As 5 Linguagens do Amor" (Gary Chapman).
    3. Psicologia e Neurociência do afeto.
    4. Princípios Bíblicos Cristãos.

    PERFIL DO CASAL (Incluindo Humor, Energia e Ciclo se disponível):
    Usuário 1: ${user1}
    Usuário 2: ${user2}
    Contexto Atual: ${context}
    Resultados do Diagnóstico de Conexão: ${quizResults || "Nenhum diagnóstico recente."}

    REGRAS:
    - As missões devem ser individuais e secretas (um não deve saber a missão do outro).
    - Devem ser práticas e realizáveis em um dia.
    - Devem focar em blindar o relacionamento e nutrir a linguagem do amor do parceiro, considerando o estado emocional e físico de ambos e as áreas que precisam de atenção no diagnóstico.
    - Se a mulher estiver em fase sensível (TPM/Menstruada), as missões do homem devem focar em acolhimento, paciência e cuidado extra.
    - O tom deve ser inspirador e sábio.

    Retorne APENAS um JSON no seguinte formato:
    [
      { "id": "unique_id", "title": "Título", "description": "Descrição", "gender": "Homem", "category": "Blindagem" },
      ...
    ]
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              gender: { type: Type.STRING, enum: ["Homem", "Mulher"] },
              category: { type: Type.STRING, enum: ["Blindagem", "Linguagem"] }
            },
            required: ["id", "title", "description", "gender", "category"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Error generating missions:", error);
    // Fallback missions
    return [
      { id: "f1", title: "Oração do Escudo", description: "Dedique 5 minutos para orar pela proteção do seu parceiro(a) hoje.", gender: "Homem", category: "Blindagem" },
      { id: "f2", title: "Elogio Sincero", description: "Encontre algo que você admira no seu cônjuge e diga a ele(a) hoje.", gender: "Homem", category: "Linguagem" },
      { id: "f3", title: "Toque de Carinho", description: "Dê um abraço de pelo menos 40 segundos ao se encontrarem hoje.", gender: "Homem", category: "Linguagem" },
      { id: "f4", title: "Oração do Escudo", description: "Dedique 5 minutos para orar pela proteção do seu parceiro(a) hoje.", gender: "Mulher", category: "Blindagem" },
      { id: "f5", title: "Elogio Sincero", description: "Encontre algo que você admira no seu cônjuge e diga a ele(a) hoje.", gender: "Mulher", category: "Linguagem" },
      { id: "f6", title: "Toque de Carinho", description: "Dê um abraço de pelo menos 40 segundos ao se encontrarem hoje.", gender: "Mulher", category: "Linguagem" },
    ];
  }
}
