import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Code2,
  Languages,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import type { AssistantMode, Conversation } from '../types/chat';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function getModeIcon(mode: AssistantMode) {
  switch (mode) {
    case 'translate':
      return <Languages className="w-3.5 h-3.5 text-violet-400 shrink-0" />;
    case 'learn':
      return <BookOpen className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    case 'code':
      return <Code2 className="w-3.5 h-3.5 text-indigo-300 shrink-0" />;
    case 'chat':
    default:
      return <MessageSquare className="w-3.5 h-3.5 text-blue-300 shrink-0" />;
  }
}

function groupConversationsByDate(items: Conversation[]): Array<{ label: string; items: Conversation[] }> {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOfWeek = startOfToday - 7 * 86_400_000;

  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const week: Conversation[] = [];
  const older: Conversation[] = [];

  for (const conv of items) {
    if (conv.updatedAt >= startOfToday) {
      today.push(conv);
    } else if (conv.updatedAt >= startOfYesterday) {
      yesterday.push(conv);
    } else if (conv.updatedAt >= startOfWeek) {
      week.push(conv);
    } else {
      older.push(conv);
    }
  }

  return [
    { label: 'Имрӯз', items: today },
    { label: 'Дирӯз', items: yesterday },
    { label: 'Ҳафтаи охир', items: week },
    { label: 'Пештар', items: older },
  ].filter((g) => g.items.length > 0);
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  isOpenMobile,
  onCloseMobile,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }, [conversations, searchQuery]);

  const groups = useMemo(() => groupConversationsByDate(filtered), [filtered]);

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editTitle.trim();
    if (trimmed) {
      onRename(id, trimmed);
    }
    setEditingId(null);
  };

  const sidebarContent = (
    <aside className="flex flex-col h-full w-[280px] bg-[#0B1022] border-r border-indigo-400/12 select-none">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-indigo-400/12 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="text-[17px] font-bold tracking-tight text-white whitespace-nowrap">
            Дониш AI
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-indigo-500/15 transition-colors cursor-pointer"
          aria-label="Пӯшидани меню"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary New Chat + Search */}
      <div className="p-3.5 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-sm shadow-indigo-950/60 transition-all whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Суҳбати нав</span>
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ҷустуҷӯ дар таърих..."
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#111833] border border-indigo-400/15 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60 transition-colors"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-slate-400 leading-relaxed">
              {searchQuery.trim()
                ? 'Ягон суҳбати мувофиқ ёфт нашуд.'
                : 'Таърихи суҳбатҳо ҳанӯз холӣ аст. Суҳбати аввалини худро оғоз кунед.'}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-400/90">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((conv) => {
                  const isActive = conv.id === activeId;
                  const isEditing = editingId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      onClick={() => {
                        if (!isEditing) {
                          onSelect(conv.id);
                          onCloseMobile();
                        }
                      }}
                      className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-indigo-500/18 text-white border border-indigo-400/25'
                          : 'text-slate-300 hover:bg-[#121936] hover:text-white border border-transparent'
                      }`}
                    >
                      {getModeIcon(conv.mode)}

                      {isEditing ? (
                        <div
                          className="flex items-center gap-1 flex-1 min-w-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(conv.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            className="w-full px-1.5 py-0.5 text-xs bg-[#080C18] border border-blue-500/60 rounded text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => commitRename(conv.id)}
                            className="p-1 text-emerald-400 hover:text-emerald-300 cursor-pointer"
                            aria-label="Сабт"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="flex-1 truncate text-[13px] font-medium">
                            {conv.title}
                          </span>
                          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => startRename(conv, e)}
                              className="p-1 rounded text-slate-400 hover:text-blue-300 hover:bg-indigo-500/20 transition-colors cursor-pointer"
                              aria-label="Иваз кардани ном"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDelete(conv.id);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                              aria-label="Нест кардан"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Install & Clear History */}
      <div className="p-3 border-t border-indigo-400/12 shrink-0 space-y-2">
        <PWAInstallButton variant="sidebar" />
        {conversations.length > 0 && (
          confirmClear ? (
            <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-rose-950/35 border border-rose-500/25">
              <span className="text-xs text-rose-200">Ҳамаро тоза кунем?</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-2 py-1 text-xs font-medium rounded bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                >
                  Бале
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 text-xs font-medium rounded text-slate-300 hover:text-white cursor-pointer"
                >
                  Не
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Тоза кардани таърих</span>
            </button>
          )
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-full shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
