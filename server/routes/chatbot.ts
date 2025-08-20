import { Router } from 'express';
import { chatbotService } from '../services/chatbot.js';

const router = Router();

// POST /api/chatbot/session - Crear nueva sesión de chat
router.post('/session', (req, res) => {
  try {
    const sessionId = chatbotService.createChatSession();
    res.json({ 
      success: true, 
      sessionId,
      message: 'Sesión de chat creada exitosamente'
    });
  } catch (error) {
    console.error('Error creando sesión de chat:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error interno del servidor' 
    });
  }
});

// POST /api/chatbot/message - Enviar mensaje al chatbot
router.post('/message', async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!sessionId || !message) {
      return res.status(400).json({
        success: false,
        error: 'sessionId y message son requeridos'
      });
    }

    const session = chatbotService.getChatSession(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Sesión no encontrada'
      });
    }

    const assistantResponse = await chatbotService.sendMessage(sessionId, message);

    res.json({
      success: true,
      response: assistantResponse
    });

  } catch (error) {
    console.error('Error enviando mensaje:', error);
    res.status(500).json({
      success: false,
      error: 'Error procesando el mensaje'
    });
  }
});

// GET /api/chatbot/history/:sessionId - Obtener historial de chat
router.get('/history/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const history = chatbotService.getChatHistory(sessionId);
    
    res.json({
      success: true,
      messages: history
    });
  } catch (error) {
    console.error('Error obteniendo historial:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo historial de chat'
    });
  }
});

// POST /api/chatbot/search - Buscar en base de conocimiento
router.post('/search', (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query es requerido'
      });
    }

    const results = chatbotService.searchKnowledgeBase(query);
    
    res.json({
      success: true,
      results
    });
  } catch (error) {
    console.error('Error en búsqueda:', error);
    res.status(500).json({
      success: false,
      error: 'Error en búsqueda'
    });
  }
});

export default router;