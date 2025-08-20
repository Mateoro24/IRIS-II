import OpenAI from 'openai';
import { v4 as uuidv4 } from 'uuid';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Base de conocimiento de Santos Law PA
export const santosLawKnowledgeBase = {
  practice_areas: [
    "Inmigración",
    "Derecho de Familia",
    "Derecho Penal",
    "Accidentes Personales",
    "Derecho Laboral",
    "Bienes Raíces"
  ],
  immigration_services: [
    "Visas de trabajo (H-1B, L-1, O-1)",
    "Green Card y residencia permanente",
    "Ciudadanía y naturalización",
    "Deportación y defensa",
    "Reunificación familiar",
    "Asylum y refugio político"
  ],
  family_law_services: [
    "Divorcio y separación",
    "Custodia de menores",
    "Pensión alimenticia",
    "Adopción",
    "Órdenes de protección"
  ],
  contact_info: {
    phone: "Teléfono principal para consultas",
    email: "Email para consultas iniciales",
    address: "Oficina principal",
    consultation: "Consulta inicial gratuita disponible"
  },
  platform_help: {
    dashboard_navigation: "El dashboard principal muestra métricas clave, análisis de rendimiento y gestión de leads",
    lead_management: "Puedes ver y gestionar todos los leads en la sección de pipeline y análisis de conversión",
    performance_metrics: "Las métricas te ayudan a entender el rendimiento de cada especialista y área de práctica",
    reports: "Los reportes te permiten analizar tendencias y tomar decisiones estratégicas"
  }
};

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatSession {
  id: string;
  messages: ChatMessage[];
  context: string;
}

// Memoria de sesiones de chat (en producción usarías una base de datos)
const chatSessions = new Map<string, ChatSession>();

export class ChatbotService {
  
  // Crear nueva sesión de chat
  createChatSession(): string {
    const sessionId = uuidv4();
    const session: ChatSession = {
      id: sessionId,
      messages: [],
      context: this.buildInitialContext()
    };
    
    chatSessions.set(sessionId, session);
    return sessionId;
  }

  // Construir contexto inicial con información de Santos Law PA
  private buildInitialContext(): string {
    return `
Eres un asistente virtual inteligente para la plataforma de gestión de leads de Santos Law PA, un bufete de abogados especializado en múltiples áreas legales.

INFORMACIÓN SOBRE SANTOS LAW PA:
- Áreas de práctica: ${santosLawKnowledgeBase.practice_areas.join(', ')}
- Servicios de inmigración: ${santosLawKnowledgeBase.immigration_services.join(', ')}
- Servicios de derecho familiar: ${santosLawKnowledgeBase.family_law_services.join(', ')}

TU FUNCIÓN:
1. Ayudar a los usuarios a navegar y entender la plataforma de gestión
2. Explicar métricas y reportes del dashboard
3. Brindar información sobre servicios legales de Santos Law PA
4. Proporcionar consejos sobre optimización de leads y conversiones
5. Responder preguntas sobre el funcionamiento de la plataforma

AYUDA CON LA PLATAFORMA:
- Dashboard: ${santosLawKnowledgeBase.platform_help.dashboard_navigation}
- Gestión de Leads: ${santosLawKnowledgeBase.platform_help.lead_management}
- Métricas: ${santosLawKnowledgeBase.platform_help.performance_metrics}
- Reportes: ${santosLawKnowledgeBase.platform_help.reports}

Siempre responde en español de manera profesional y útil. Si no tienes información específica, sugiere contactar directamente con Santos Law PA.
    `;
  }

  // Obtener sesión de chat
  getChatSession(sessionId: string): ChatSession | null {
    return chatSessions.get(sessionId) || null;
  }

  // Enviar mensaje al chatbot
  async sendMessage(sessionId: string, userMessage: string): Promise<ChatMessage> {
    const session = this.getChatSession(sessionId);
    if (!session) {
      throw new Error('Sesión de chat no encontrada');
    }

    // Agregar mensaje del usuario a la sesión
    const userChatMessage: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };
    
    session.messages.push(userChatMessage);

    try {
      // Preparar contexto para OpenAI
      const messages = [
        { role: 'system', content: session.context },
        ...session.messages.slice(-10).map(msg => ({ // Solo últimos 10 mensajes para contexto
          role: msg.role,
          content: msg.content
        }))
      ] as any;

      // Llamada a OpenAI
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini', // Modelo más eficiente
        messages: messages,
        max_tokens: 500,
        temperature: 0.7,
      });

      const assistantResponse = completion.choices[0]?.message?.content || 'Lo siento, no pude procesar tu consulta.';

      // Crear mensaje de respuesta del asistente
      const assistantMessage: ChatMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: assistantResponse,
        timestamp: new Date()
      };

      // Agregar respuesta del asistente a la sesión
      session.messages.push(assistantMessage);

      return assistantMessage;

    } catch (error) {
      console.error('Error al comunicarse con OpenAI:', error);
      
      // Respuesta de fallback
      const fallbackMessage: ChatMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: 'Disculpa, estoy experimentando problemas técnicos. Por favor, intenta de nuevo en un momento o contacta directamente con Santos Law PA para asistencia inmediata.',
        timestamp: new Date()
      };

      session.messages.push(fallbackMessage);
      return fallbackMessage;
    }
  }

  // Obtener historial de chat
  getChatHistory(sessionId: string): ChatMessage[] {
    const session = this.getChatSession(sessionId);
    return session ? session.messages : [];
  }

  // Limpiar sesiones antiguas (para optimizar memoria)
  cleanupOldSessions(): void {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    Array.from(chatSessions.entries()).forEach(([sessionId, session]) => {
      const lastMessage = session.messages[session.messages.length - 1];
      if (lastMessage && lastMessage.timestamp < thirtyMinutesAgo) {
        chatSessions.delete(sessionId);
      }
    });
  }

  // Buscar en la base de conocimiento
  searchKnowledgeBase(query: string): string[] {
    const lowercaseQuery = query.toLowerCase();
    const results: string[] = [];

    // Buscar en áreas de práctica
    santosLawKnowledgeBase.practice_areas.forEach(area => {
      if (area.toLowerCase().includes(lowercaseQuery)) {
        results.push(`Área de práctica: ${area}`);
      }
    });

    // Buscar en servicios de inmigración
    santosLawKnowledgeBase.immigration_services.forEach(service => {
      if (service.toLowerCase().includes(lowercaseQuery)) {
        results.push(`Servicio de inmigración: ${service}`);
      }
    });

    // Buscar en servicios de derecho familiar
    santosLawKnowledgeBase.family_law_services.forEach(service => {
      if (service.toLowerCase().includes(lowercaseQuery)) {
        results.push(`Servicio de derecho familiar: ${service}`);
      }
    });

    return results;
  }
}

// Crear instancia única del servicio
export const chatbotService = new ChatbotService();

// Limpiar sesiones cada 30 minutos
setInterval(() => {
  chatbotService.cleanupOldSessions();
}, 30 * 60 * 1000);