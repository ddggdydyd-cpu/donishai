import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Code2, Languages, Menu, MessageSquare, Plus } from 'lucide-react';
import type { AssistantMode, Attachment, ChatMessage, Conversation, TranslationConfig } from './types/chat';
import { DEFAULT_TRANSLATION_CONFIG, MODE_METADATA, MODE_ORDER } from './constants/modes';
import { Sidebar } from './components/Sidebar';
import { MessageList } from './components/MessageList';
import { Composer } from './components/Composer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';

const STORAGE_KEY = 'donish_ai_conversations_v1';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveConversations(items: Conversation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Strip heavy base64 attachments if localStorage quota is exceeded
    try {
      const compact = items.map((c) => ({
        ...c,
        messages: c.messages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((a) => ({
            ...a,
            data: '',
            previewUrl: '',
          })),
        })),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage failure
    }
  }
}

function getModeTabIcon(mode: AssistantMode) {
  switch (mode) {
    case 'translate':
      return <Languages className="w-3.5 h-3.5 shrink-0" />;
    case 'learn':
      return <BookOpen className="w-3.5 h-3.5 shrink-0" />;
    case 'code':
      return <Code2 className="w-3.5 h-3.5 shrink-0" />;
    case 'chat':
    default:
      return <MessageSquare className="w-3.5 h-3.5 shrink-0" />;
  }
}

export default function App() {
  const initialConversations = useMemo(() => loadConversations(), []);

  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(() => {
    if (initialConversations.length === 0) return null;
    const latest = [...initialConversations].sort((a, b) => b.updatedAt - a.updatedAt)[0];
    return latest?.id || null;
  });
  const [draftMode, setDraftMode] = useState<AssistantMode>('chat');
  const [translationConfig, setTranslationConfig] = useState<TranslationConfig>(DEFAULT_TRANSLATION_CONFIG);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId],
  );

  const currentMode: AssistantMode = activeConversation ? activeConversation.mode : draftMode;
  const currentTranslationConfig = activeConversation?.translationConfig || translationConfig;

  const stopActiveStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const handleModeChange = (nextMode: AssistantMode) => {
    if (isStreaming) {
      stopActiveStream();
    }
    if (activeConversation) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? { ...c, mode: nextMode, updatedAt: Date.now() }
            : c,
        ),
      );
    } else {
      setDraftMode(nextMode);
    }
  };

  const handleTranslationConfigChange = (cfg: TranslationConfig) => {
    setTranslationConfig(cfg);
    if (activeConversation) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id ? { ...c, translationConfig: cfg } : c,
        ),
      );
    }
  };

  const handleNewChat = () => {
    stopActiveStream();
    setActiveId(null);
  };

  const handleSelectConversation = (id: string) => {
    if (id !== activeId) {
      stopActiveStream();
      setActiveId(id);
    }
  };

  const handleDeleteConversation = (id: string) => {
    if (id === activeId) {
      stopActiveStream();
    }
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handleRenameConversation = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c)),
    );
  };

  const handleClearAll = () => {
    stopActiveStream();
    setConversations([]);
    setActiveId(null);
  };

  const fetchAutoTitle = useCallback(async (convId: string, firstPrompt: string, mode: AssistantMode) => {
    try {
      const res = await fetch('/api/chat/title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: firstPrompt, mode }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { title?: string };
      if (data?.title) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, title: data.title! } : c)),
        );
      }
    } catch {
      // Keep fallback truncated title
    }
  }, []);

  const streamAssistantReply = useCallback(
    async (
      convId: string,
      historyMessages: ChatMessage[],
      mode: AssistantMode,
      transCfg: TranslationConfig,
      assistantMsgId: string,
      isFirstTurn: boolean,
      firstUserText: string,
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);

      try {
        const payload = {
          mode,
          translationConfig: transCfg,
          messages: historyMessages
            .filter((m) => !m.isError)
            .map((m) => ({
              role: m.role,
              text: m.text,
              attachments: m.attachments
                ?.filter((a) => Boolean(a.data && a.mimeType))
                .map((a) => ({
                  name: a.name,
                  mimeType: a.mimeType,
                  data: a.data,
                })),
            })),
        };

        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMessage = 'Дархост ба сервер бо хатогӣ анҷом ёфт.';
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson?.error) errMessage = errJson.error;
          } catch {
            // Use default message
          }
          setConversations((prev) =>
            prev.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, text: errMessage, isError: true } : m,
                    ),
                  }
                : c,
            ),
          );
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('Маҷрои маълумот дастрас нест.');
        }

        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let accumulated = '';

        while (true) {
          const { done, value } = await reader.read();
          if (value) {
            buffer += decoder.decode(value, { stream: !done });
          } else if (done) {
            buffer += decoder.decode();
          }

          const lines = buffer.split('\n');
          buffer = done ? '' : lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr) continue;

            try {
              const parsed = JSON.parse(jsonStr) as { text?: string; error?: string; done?: boolean };
              if (parsed.error) {
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === convId
                      ? {
                          ...c,
                          messages: c.messages.map((m) =>
                            m.id === assistantMsgId
                              ? { ...m, text: parsed.error!, isError: true }
                              : m,
                          ),
                        }
                      : c,
                  ),
                );
                return;
              }
              if (parsed.text) {
                accumulated += parsed.text;
                const snapshot = accumulated;
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === convId
                      ? {
                          ...c,
                          updatedAt: Date.now(),
                          messages: c.messages.map((m) =>
                            m.id === assistantMsgId ? { ...m, text: snapshot } : m,
                          ),
                        }
                      : c,
                  ),
                );
              }
            } catch {
              // Ignore incomplete JSON line
            }
          }

          if (done) break;
        }

        if (!accumulated.trim()) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId && !m.isError
                        ? {
                            ...m,
                            text: 'Ҷавоб аз сервер гирифта нашуд. Лутфан боз як бор кӯшиш кунед.',
                            isError: true,
                          }
                        : m,
                    ),
                  }
                : c,
            ),
          );
          return;
        }

        if (isFirstTurn && firstUserText.trim()) {
          void fetchAutoTitle(convId, firstUserText, mode);
        }
      } catch (err) {
        const isAbort = err instanceof DOMException && err.name === 'AbortError';
        if (!isAbort) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId
                        ? {
                            ...m,
                            text:
                              m.text ||
                              'Пайваст бо сервер қатъ шуд. Лутфан бори дигар кӯшиш кунед.',
                            isError: !m.text,
                          }
                        : m,
                    ),
                  }
                : c,
            ),
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [fetchAutoTitle],
  );

  const handleSendMessage = (text: string, attachments: Attachment[] = []) => {
    if (isStreaming) return;
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      text: text || (attachments.length > 0 ? 'Ин тасвирро таҳлил кун.' : ''),
      timestamp: now,
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    const assistantMsg: ChatMessage = {
      id: generateId(),
      role: 'model',
      text: '',
      timestamp: now + 1,
    };

    if (activeConversation) {
      const nextHistory = [...activeConversation.messages, userMsg];
      const isFirstTurn = activeConversation.messages.length === 0;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: now,
                messages: [...nextHistory, assistantMsg],
              }
            : c,
        ),
      );
      void streamAssistantReply(
        activeConversation.id,
        nextHistory,
        activeConversation.mode,
        activeConversation.translationConfig || translationConfig,
        assistantMsg.id,
        isFirstTurn,
        userMsg.text,
      );
    } else {
      const newId = generateId();
      const fallbackTitle =
        userMsg.text.length > 38 ? `${userMsg.text.slice(0, 38)}...` : userMsg.text;
      const newConv: Conversation = {
        id: newId,
        title: fallbackTitle || 'Суҳбати нав',
        mode: draftMode,
        messages: [userMsg, assistantMsg],
        createdAt: now,
        updatedAt: now,
        translationConfig,
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(newId);
      void streamAssistantReply(
        newId,
        [userMsg],
        draftMode,
        translationConfig,
        assistantMsg.id,
        true,
        userMsg.text,
      );
    }
  };

  const handleRegenerate = () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    const lastMsg = msgs[msgs.length - 1];
    const trimmedHistory = lastMsg.role === 'model' ? msgs.slice(0, -1) : msgs;
    if (trimmedHistory.length === 0) return;

    const newAssistantMsg: ChatMessage = {
      id: generateId(),
      role: 'model',
      text: '',
      timestamp: Date.now(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: Date.now(),
              messages: [...trimmedHistory, newAssistantMsg],
            }
          : c,
      ),
    );

    void streamAssistantReply(
      activeConversation.id,
      trimmedHistory,
      activeConversation.mode,
      activeConversation.translationConfig || translationConfig,
      newAssistantMsg.id,
      false,
      '',
    );
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#080C18] text-[#EDF2FF]">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 right-1/4 w-[520px] h-[520px] rounded-full bg-blue-600/8 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 w-[480px] h-[480px] rounded-full bg-violet-600/8 blur-[120px]" />
      </div>

      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isOpenMobile={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onRename={handleRenameConversation}
        onDelete={handleDeleteConversation}
        onClearAll={handleClearAll}
      />

      <div className="relative z-10 flex flex-col flex-1 min-w-0 h-full">
        <header className="h-16 pt-[env(safe-area-inset-top)] px-3 sm:px-6 border-b border-indigo-400/12 bg-[#080C18]/85 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-500/15 transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Кушодани таърихи суҳбат"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden md:inline text-sm font-semibold text-slate-100 truncate max-w-[220px]">
              {activeConversation ? activeConversation.title : 'Суҳбати нав'}
            </span>
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-[#0F152A] border border-indigo-400/15 overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Реҷаҳои ёвар"
          >
            {MODE_ORDER.map((modeId) => {
              const meta = MODE_METADATA[modeId];
              const isSelected = currentMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={isStreaming}
                  onClick={() => handleModeChange(modeId)}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                    isSelected
                      ? 'bg-gradient-to-r from-blue-600/85 to-violet-600/85 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-indigo-500/10'
                  } ${isStreaming ? 'opacity-65 cursor-not-allowed' : ''}`}
                >
                  {getModeTabIcon(modeId)}
                  <span className="hidden sm:inline">{meta.label}</span>
                  <span className="sm:hidden">{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-blue-200 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
              aria-label="Суҳбати нав"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Суҳбати нав</span>
            </button>
          </div>
        </header>

        <OfflineBanner />

        <MessageList
          mode={currentMode}
          messages={activeConversation?.messages || []}
          isStreaming={isStreaming}
          onSelectStarter={(prompt) => handleSendMessage(prompt)}
          onRegenerate={handleRegenerate}
        />

        <Composer
          mode={currentMode}
          isStreaming={isStreaming}
          translationConfig={currentTranslationConfig}
          onChangeTranslationConfig={handleTranslationConfigChange}
          onSend={handleSendMessage}
          onStop={stopActiveStream}
        />
      </div>
    </div>
  );
}
