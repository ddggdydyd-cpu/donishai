import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Check,
  Code2,
  Copy,
  Languages,
  MessageSquare,
  RotateCcw,
} from 'lucide-react';
import type { AssistantMode, ChatMessage } from '../types/chat';
import { MODE_METADATA } from '../constants/modes';
import { MarkdownRenderer } from './MarkdownRenderer';
import { BrandMark } from './BrandMark';

interface MessageListProps {
  mode: AssistantMode;
  messages: ChatMessage[];
  isStreaming: boolean;
  onSelectStarter: (prompt: string) => void;
  onRegenerate: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('tg-TJ', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function getModeHeroIcon(mode: AssistantMode) {
  switch (mode) {
    case 'translate':
      return <Languages className="w-5 h-5 text-violet-300" />;
    case 'learn':
      return <BookOpen className="w-5 h-5 text-blue-300" />;
    case 'code':
      return <Code2 className="w-5 h-5 text-indigo-300" />;
    case 'chat':
    default:
      return <MessageSquare className="w-5 h-5 text-blue-300" />;
  }
}

export const MessageList: React.FC<MessageListProps> = ({
  mode,
  messages,
  isStreaming,
  onSelectStarter,
  onRegenerate,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, isStreaming]);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (messages.length === 0) {
    const meta = MODE_METADATA[mode];
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8 flex items-center justify-center">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-[#111833] border border-indigo-400/20 flex items-center justify-center mb-4">
              {getModeHeroIcon(mode)}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance max-w-xl">
              {meta.headline}
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-slate-300/90 max-w-lg leading-relaxed">
              {meta.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {meta.starters.map((starter) => (
              <button
                key={starter.title}
                type="button"
                onClick={() => onSelectStarter(starter.prompt)}
                className="group text-left p-4 rounded-xl bg-[#0F152A] hover:bg-[#141D38] border border-indigo-400/14 hover:border-violet-400/35 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-white group-hover:text-blue-200 transition-colors">
                    {starter.title}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-violet-300 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {starter.prompt}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isLastModel = !isUser && idx === messages.length - 1;

          if (isUser) {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-2">
                      {msg.attachments.map((att) => (
                        <img
                          key={att.id}
                          src={att.previewUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="max-h-48 rounded-xl border border-indigo-400/25 object-cover"
                        />
                      ))}
                    </div>
                  )}
                  <div className="px-4 py-3 rounded-2xl rounded-tr-sm bg-gradient-to-br from-blue-600/28 to-violet-600/28 border border-indigo-400/25 text-slate-50 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </div>
                  <div className="flex justify-end text-[11px] text-slate-500 tabular-nums px-1">
                    {formatTime(msg.timestamp)}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-3.5">
              <div className="mt-0.5 shrink-0">
                <BrandMark className="w-7 h-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
                  <span className="font-semibold text-slate-200">Дониш AI</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTime(msg.timestamp)}</span>
                </div>

                {msg.isError ? (
                  <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-200 text-sm flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-2 flex-1">
                      <p>{msg.text}</p>
                      <button
                        type="button"
                        onClick={onRegenerate}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-xs font-medium text-rose-100 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Аз нав кӯшиш кардан</span>
                      </button>
                    </div>
                  </div>
                ) : msg.text ? (
                  <MarkdownRenderer content={msg.text} />
                ) : (
                  <div className="py-2 flex items-center gap-2 text-sm text-slate-400">
                    <span className="inline-block w-2 h-4 bg-violet-400/80 rounded-xs animate-pulse" />
                    <span>Ҷавоб омода шуда истодааст...</span>
                  </div>
                )}

                {!msg.isError && msg.text && !(isStreaming && isLastModel) && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg.id, msg.text)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-[#141C36] transition-colors cursor-pointer"
                    >
                      {copiedMsgId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Нусха шуд</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Нусхабардорӣ</span>
                        </>
                      )}
                    </button>

                    {isLastModel && (
                      <button
                        type="button"
                        onClick={onRegenerate}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-[#141C36] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Аз нав сохтан</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
