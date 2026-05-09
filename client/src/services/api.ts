import { ChatRequest, ChatResponse, HealthStatus } from '../types/chat';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const AI_UNAVAILABLE_MESSAGE = 'AI service is temporarily unavailable. Please check API billing or try again later.';

export class ApiService {
  static async healthCheck(): Promise<HealthStatus> {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new Error('Health check failed');
    }
    return response.json();
  }

  static async sendMessage(query: string): Promise<ChatResponse> {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query } as ChatRequest),
      });
    } catch {
      return { answer: AI_UNAVAILABLE_MESSAGE };
    }

    if (!response.ok) {
      return { answer: AI_UNAVAILABLE_MESSAGE };
    }

    return response.json();
  }
}
