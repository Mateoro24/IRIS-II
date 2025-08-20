import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageCircle, X, Bot, User, Scale } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
import { ScrollArea } from './scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from './card';
import { Badge } from './badge';
import { useMutation, useQuery } from '@tanstack/react-query';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatbotProps {
  isOpen: boolean;
  onToggle: () => void;
}

const CHATBOT_API_BASE = '/api/chatbot';

// API functions
const createChatSession = async (): Promise<{ sessionId: string }> => {
  const response = await fetch(`${CHATBOT_API_BASE}/session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Error creando sesión de chat');
  }

  return response.json();
};

const sendMessage = async ({ sessionId, message }: { sessionId: string; message: string }): Promise<{ response: ChatMessage }> => {
  const response = await fetch(`${CHATBOT_API_BASE}/message`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sessionId, message }),
  });

  if (!response.ok) {
    throw new Error('Error enviando mensaje');
  }

  return response.json();
};

const getChatHistory = async (sessionId: string): Promise<{ messages: ChatMessage[] }> => {
  const response = await fetch(`${CHATBOT_API_BASE}/history/${sessionId}`);

  if (!response.ok) {
    throw new Error('Error obteniendo historial');
  }

  return response.json();
};

export function Chatbot({ isOpen, onToggle }: ChatbotProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Create chat session mutation
  const createSessionMutation = useMutation({
    mutationFn: createChatSession,
    onSuccess: (data) => {
      setSessionId(data.sessionId);
      // Add welcome message
      const welcomeMessage: ChatMessage = {
        id: 'welcome',
        role: 'assistant',
        content: '¡Hola! Soy tu asistente virtual para Santos Law PA. Puedo ayudarte a navegar por la plataforma, explicar métricas del dashboard, y responder preguntas sobre nuestros servicios legales. ¿En qué puedo asistirte hoy?',
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    },
    onError: (error) => {
      console.error('Error creating chat session:', error);
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: sendMessage,
    onSuccess: (data) => {
      setMessages((prev) => [...prev, data.response]);
      setIsTyping(false);
    },
    onError: (error) => {
      console.error('Error sending message:', error);
      setIsTyping(false);
    },
  });

  // Get chat history query
  const { data: historyData } = useQuery({
    queryKey: ['chatHistory', sessionId],
    queryFn: () => getChatHistory(sessionId!),
    enabled: !!sessionId,
    refetchInterval: false,
  });

  // Scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize chat session when opened
  useEffect(() => {
    if (isOpen && !sessionId) {
      createSessionMutation.mutate();
    }
  }, [isOpen, sessionId]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !sessionId) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);
    setInputMessage('');

    sendMessageMutation.mutate({
      sessionId,
      message: inputMessage,
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) {
    return (
      <Button
        onClick={onToggle}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-xl z-50 santos-justice-symbol"
        style={{
          background: 'linear-gradient(135deg, var(--santos-navy) 0%, var(--santos-charcoal) 100%)',
          border: '2px solid var(--santos-gold)'
        }}
      >
        <MessageCircle className="h-6 w-6 text-white" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 w-96 h-[600px] shadow-2xl z-50 flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{background: 'linear-gradient(135deg, var(--santos-navy) 0%, var(--santos-gold) 100%)'}}>
            <Scale className="h-4 w-4 text-white" />
          </div>
          <div>
            <CardTitle className="santos-subheading text-sm">Asistente Santos Law PA</CardTitle>
            <Badge style={{backgroundColor: 'var(--santos-light-gold)', color: 'var(--santos-navy)'}} className="text-xs font-medium">
              ⚖️ En línea
            </Badge>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          className="h-8 w-8 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 min-h-0">
        <ScrollArea className="flex-1 px-4 max-h-[450px]">
          <div className="space-y-4 py-4 min-h-full">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`flex items-start space-x-2 max-w-[280px] ${
                    message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                      message.role === 'user'
                        ? 'bg-blue-600'
                        : 'bg-gray-600'
                    }`}
                  >
                    {message.role === 'user' ? (
                      <User className="h-3 w-3 text-white" />
                    ) : (
                      <Bot className="h-3 w-3 text-white" />
                    )}
                  </div>
                  <div
                    className={`rounded-lg p-3 break-words ${
                      message.role === 'user'
                        ? 'santos-navy-accent text-white'
                        : 'santos-card santos-body'
                    }`}
                    style={message.role === 'user' ? {background: 'var(--santos-navy)'} : {}}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
                    <p
                      className={`text-xs mt-2 opacity-75 ${
                        message.role === 'user'
                          ? 'text-white'
                          : 'text-gray-500'
                      }`}
                    >
                      {formatTime(message.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="flex items-start space-x-2 max-w-[280px]">
                  <div className="w-6 h-6 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="h-3 w-3 text-white" />
                  </div>
                  <div className="santos-card rounded-lg p-3">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="border-t p-4">
          <div className="flex items-center space-x-2">
            <Input
              ref={inputRef}
              placeholder="Escribe tu mensaje..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={!sessionId || sendMessageMutation.isPending}
              className="flex-1"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || !sessionId || sendMessageMutation.isPending}
              size="sm"
              className="px-3"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            Powered by ChatGPT • Santos Law PA Assistant
          </p>
        </div>
      </CardContent>
    </Card>
  );
}