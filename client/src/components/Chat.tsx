import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatMessage } from '@shared/types';
import { useSocket } from '../hooks/useSocket';

export function Chat({ fill = false }: { fill?: boolean }) {
  const socket = useSocket();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMessage = (msg: ChatMessage) =>
      setMessages((prev) => [...prev.slice(-49), msg]);
    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:message', onMessage);
    };
  }, [socket]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function send(e: FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    socket.emit('chat:send', { content });
    setText('');
  }

  return (
    <div className={`card chat${fill ? ' fill' : ''}`}>
      <h2>Chat</h2>
      <div className="chat-messages">
        {messages.length === 0 && (
          <p className="muted" style={{ fontSize: 14 }}>
            Aucun message. Lance la conversation !
          </p>
        )}
        {messages.map((m) => (
          <div className="chat-msg" key={m.id}>
            <span className="who">{m.pseudo}</span> {m.content}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="row" style={{ marginTop: 10 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message…"
          maxLength={500}
        />
        <button type="submit">Envoyer</button>
      </form>
    </div>
  );
}
