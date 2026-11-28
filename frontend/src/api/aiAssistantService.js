import { apiClient } from './apiClient';
import { env } from '../config/env';
import { aiFallback, aiTopics } from '../mock/data/aiResponses';

/**
 * AI farming assistant service.
 *
 * ⚠ SIMULATED: in mock mode there is NO AI model. Answers are predefined texts picked by
 * keyword matching (see src/mock/data/aiResponses.js). The UI clearly labels this.
 *
 * When a real AI backend exists, only the apiService below needs to work:
 *   POST /assistant/chat  { message, language: 'ur'|'en', history: [{ role, content }] }
 *     → { reply, followUps?: string[] }
 */

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Picks the topic whose keywords appear most often in the question. */
function matchTopic(message) {
  const text = message.toLowerCase();
  let best = null;
  let bestScore = 0;
  aiTopics.forEach((topic) => {
    const keywords = [...topic.keywords.en, ...topic.keywords.ur];
    const score = keywords.reduce((sum, keyword) => (text.includes(keyword.toLowerCase()) ? sum + keyword.length : sum), 0);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  });
  return best;
}

const mockService = {
  /**
   * @param {string} message   the farmer's question
   * @param {object} options   { language: 'ur'|'en', topicId? } – topicId is sent by suggested questions
   */
  ask: async (message, { language = 'ur', topicId } = {}) => {
    // Simulate "thinking" time so the typing animation is visible.
    await wait(900 + Math.random() * 900);
    const topic = (topicId && aiTopics.find((t) => t.id === topicId)) || matchTopic(message);
    const lang = language === 'en' ? 'en' : 'ur';
    return {
      reply: topic ? topic.answer[lang] : aiFallback[lang],
      followUps: topic?.followUps?.[lang] ?? [],
      simulated: true,
    };
  },
};

const apiService = {
  ask: (message, { language = 'ur', history = [] } = {}) => apiClient.post('/assistant/chat', { message, language, history }),
};

export const aiAssistantService = env.useMock ? mockService : apiService;
