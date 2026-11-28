import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Database, Eraser, FlaskConical, Send, User } from 'lucide-react';
import { Button, ConfirmDialog, PageHeader, errorMessage } from '../../components/ui';
import { assistantService } from '../../services/assistantService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatPKR, formatTime } from '../../utils/format';
import { formatDistance } from '../../utils/geo';
import './AssistantPage.css';

const SUGGESTIONS = ['Find the cheapest tubewell near me', 'Which solar tubewells are available?', 'When should I irrigate wheat?', 'Why are my crop leaves yellow?', 'How does water sharing work?'];

const storageKey = (userId) => `paanipact-chat:${userId}`;
const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function loadHistory(userId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId))) ?? [];
  } catch {
    return [];
  }
}

/**
 * AI search assistant – SIMULATED in mock mode (keyword rules, no AI model).
 * Tubewell questions are answered from the stored tubewell records, so prices and
 * availability are never invented. Chat history is kept on this device.
 */
export default function AssistantPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [messages, setMessages] = useState(() => loadHistory(user.id));
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey(user.id), JSON.stringify(messages.slice(-60)));
    } catch {
      /* storage full – history just won't persist */
    }
  }, [messages, user.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking]);

  const ask = async (text) => {
    const question = text.trim();
    if (!question || thinking) return;
    setInput('');
    setMessages((list) => [...list, { id: `m-${Date.now()}`, role: 'user', text: question, time: nowTime() }]);
    setThinking(true);
    try {
      const answer = await assistantService.askAssistant(question);
      setMessages((list) => [...list, { id: `m-${Date.now()}-a`, role: 'assistant', text: answer.answer, tubewells: answer.tubewells, grounded: answer.grounded, followUps: answer.followUps, time: nowTime() }]);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setThinking(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      ask(input);
    }
  };

  const clear = () => {
    setMessages([]);
    setConfirmClear(false);
    toast.info('Chat cleared.');
  };

  return (
    <div className="page assistant">
      <PageHeader
        title="AI Assistant"
        description="Ask about tubewells near you, irrigation timing or crop problems."
        actions={
          <Button variant="secondary" icon={Eraser} onClick={() => setConfirmClear(true)} disabled={!messages.length}>
            Clear chat
          </Button>
        }
      />

      <div className="assistant__notice" role="note">
        <FlaskConical size={16} aria-hidden="true" />
        <span>Simulated assistant for the prototype. Tubewell answers use the stored tubewell records; other answers are prepared texts – always confirm advice with your local agriculture office.</span>
      </div>

      <section className="chat" aria-label="Chat with the assistant">
        <div className="chat__messages" ref={scrollRef} aria-live="polite">
          {messages.length === 0 && (
            <div className="chat__welcome">
              <span className="chat__welcome-icon" aria-hidden="true">
                <Bot size={28} />
              </span>
              <h2>Hello, {user.name.split(' ')[0]}!</h2>
              <p className="muted">Try “cheapest tubewell near me” or pick a suggestion below.</p>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`bubble-row bubble-row--${m.role}`}>
              <span className={`bubble-avatar bubble-avatar--${m.role}`} aria-hidden="true">
                {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </span>
              <div className="bubble-wrap">
                <div className={`bubble bubble--${m.role}`} style={{ whiteSpace: 'pre-line' }}>
                  {m.text}
                </div>
                {m.tubewells?.length > 0 && (
                  <div className="followups">
                    {m.tubewells.map((t) => (
                      <Link key={t.id} to={`/farmer/tubewells/${t.id}`} className="chip">
                        {t.name} · {formatPKR(t.pricePerHour)}/h{t.distanceKm != null ? ` · ${formatDistance(t.distanceKm)}` : ''}
                      </Link>
                    ))}
                  </div>
                )}
                <span className="bubble-meta">
                  {m.role === 'assistant' ? 'PaaniPact assistant' : 'You'} · {formatTime(m.time)}
                  {m.grounded && (
                    <>
                      {' · '}
                      <Database size={11} aria-hidden="true" /> from tubewell records
                    </>
                  )}
                </span>
                {m.role === 'assistant' && m.followUps?.length > 0 && (
                  <div className="followups">
                    {m.followUps.map((q) => (
                      <button key={q} type="button" className="chip" onClick={() => ask(q)} disabled={thinking}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {thinking && (
            <div className="bubble-row bubble-row--assistant">
              <span className="bubble-avatar bubble-avatar--assistant" aria-hidden="true">
                <Bot size={16} />
              </span>
              <div className="bubble bubble--assistant bubble--typing" aria-label="Assistant is typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        <div className="chat__suggestions">
          <p className="text-xs muted">Suggested questions</p>
          <div className="chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => ask(s)} disabled={thinking}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <form
          className="chat__input"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <textarea ref={inputRef} className="input" rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="Type your question…" aria-label="Your question" maxLength={500} />
          <Button type="submit" icon={Send} disabled={!input.trim() || thinking} className="chat__send">
            Send
          </Button>
        </form>
      </section>

      <ConfirmDialog open={confirmClear} title="Clear chat?" message="This removes the conversation from this device." confirmLabel="Clear chat" onConfirm={clear} onCancel={() => setConfirmClear(false)} />
    </div>
  );
}
