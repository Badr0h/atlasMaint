import { describe, expect, it } from 'vitest';
import type { AssistantEvent, ChatMessage } from '../../api/types';
import { applyEvent, mergeSnapshot } from './messages';

const message = (over: Partial<ChatMessage> = {}): ChatMessage => ({
  id: 1,
  conversationId: 1,
  question: 'q',
  status: 'RUNNING',
  answer: null,
  partial: 'Bonjour',
  stage: 'GENERATING',
  feedback: null,
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

const delta = (text: string, offset: number): AssistantEvent => ({
  type: 'delta',
  messageId: 1,
  conversationId: 1,
  text,
  offset,
  stage: null,
  message: null,
});

describe('applyEvent', () => {
  it('ajoute la suite d’une réponse', () => {
    const { messages, resync } = applyEvent([message()], delta(' à tous', 7));

    expect(messages[0].partial).toBe('Bonjour à tous');
    expect(resync).toBeNull();
  });

  it('ignore un morceau déjà reçu', () => {
    const before = [message()];

    expect(applyEvent(before, delta('Bon', 0)).messages).toBe(before);
  });

  it('demande une resynchronisation quand il manque un morceau', () => {
    expect(applyEvent([message()], delta('fin', 20)).resync).toBe(1);
  });
});

describe('mergeSnapshot', () => {
  it('garde le texte le plus avancé face à un instantané plus ancien', () => {
    const [merged] = mergeSnapshot([message({ partial: 'Bonjour à tous' })], message({ partial: 'Bon' }));

    expect(merged.partial).toBe('Bonjour à tous');
  });
});
