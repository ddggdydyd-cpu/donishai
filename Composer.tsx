import React, { useRef, useState } from 'react';
import { ArrowLeftRight, ArrowUp, ImagePlus, Square, X } from 'lucide-react';
import type { AssistantMode, Attachment, TranslationConfig, TranslationStyle } from '../types/chat';
import { MODE_METADATA, TARGET_LANGUAGES, TRANSLATION_LANGUAGES } from '../constants/modes';

interface ComposerProps {
  mode: AssistantMode;
  isStreaming: boolean;
  translationConfig: TranslationConfig;
  onChangeTranslationConfig: (cfg: TranslationConfig) => void;
  onSend: (text: string, attachments: Attachment[]) => void;
  onStop: () => void;
}

export const Composer: React.FC<ComposerProps> = ({
  mode,
  isStreaming,
  translationConfig,
  onChangeTranslationConfig,
  onSend,
  onStop,
}) => {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const meta = MODE_METADATA[mode];

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  };

  const handleSubmit = () => {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || isStreaming) return;
    onSend(trimmed, attachments);
    setText('');
    setAttachments([]);
    setUploadError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);

    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('Танҳо файлҳои тасвирӣ (PNG, JPG, WebP) дастгирӣ мешаванд.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Андозаи тасвир набояд аз 5 МБ зиёд бошад.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      if (base64) {
        setAttachments((prev) => [
          ...prev.slice(0, 2),
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: file.type,
            data: base64,
            previewUrl: result,
          },
        ]);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const swapLanguages = () => {
    const nextSource = translationConfig.targetLang;
    const nextTarget =
      translationConfig.sourceLang === 'Худкор' ? 'Тоҷикӣ' : translationConfig.sourceLang;
    if (nextSource !== nextTarget) {
      onChangeTranslationConfig({
        ...translationConfig,
        sourceLang: nextSource,
        targetLang: nextTarget,
      });
    }
  };

  const canSend = (text.trim().length > 0 || attachments.length > 0) && !isStreaming;

  return (
    <div className="px-3 sm:px-8 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 shrink-0">
      <div className="max-w-3xl mx-auto">
        {/* Contextual Translation Toolbar */}
        {mode === 'translate' && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#0F152A] border border-indigo-400/15">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={translationConfig.sourceLang}
                onChange={(e) =>
                  onChangeTranslationConfig({ ...translationConfig, sourceLang: e.target.value })
                }
                aria-label="Забони манбаъ"
                className="px-2.5 py-1 rounded-lg bg-[#161E3B] border border-indigo-400/20 text-xs font-medium text-slate-200 focus:outline-none focus:border-blue-500/60 cursor-pointer"
              >
                {TRANSLATION_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={swapLanguages}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-indigo-500/20 transition-colors cursor-pointer"
                aria-label="Иваз кардани самти тарҷума"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>

              <select
                value={translationConfig.targetLang}
                onChange={(e) =>
                  onChangeTranslationConfig({ ...translationConfig, targetLang: e.target.value })
                }
                aria-label="Забони ҳадаф"
                className="px-2.5 py-1 rounded-lg bg-[#161E3B] border border-indigo-400/20 text-xs font-medium text-blue-200 focus:outline-none focus:border-blue-500/60 cursor-pointer"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#090D1C] border border-indigo-400/12">
              {(
                [
                  { id: 'natural', label: 'Равон' },
                  { id: 'literary', label: 'Адабӣ' },
                  { id: 'detailed', label: 'Бо тавзеҳ' },
                ] as Array<{ id: TranslationStyle; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onChangeTranslationConfig({ ...translationConfig, style: item.id })
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    translationConfig.style === item.id
                      ? 'bg-indigo-500/28 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Input Box */}
        <div className="rounded-2xl bg-[#0F152A] border border-indigo-400/20 focus-within:border-blue-500/55 transition-colors shadow-lg shadow-black/25">
          {attachments.length > 0 && (
            <div className="px-4 pt-3 flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="relative group rounded-lg overflow-hidden border border-indigo-400/25 bg-[#090D1C]"
                >
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    className="absolute top-1 right-1 p-0.5 rounded-full bg-black/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                    aria-label="Ҳазфи тасвир"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {uploadError && (
            <div className="px-4 pt-2.5 text-xs text-rose-300">{uploadError}</div>
          )}

          <div className="px-4 pt-3 pb-2">
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                adjustHeight();
              }}
              onKeyDown={handleKeyDown}
              placeholder={meta.placeholder}
              className="w-full resize-none bg-transparent text-[15px] text-white placeholder:text-slate-500 focus:outline-none leading-relaxed max-h-[200px]"
            />
          </div>

          <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-blue-200 hover:bg-indigo-500/15 transition-colors cursor-pointer"
                aria-label="Замимаи тасвир"
              >
                <ImagePlus className="w-4 h-4" />
                <span className="hidden sm:inline">Тасвир</span>
              </button>
              <span className="hidden sm:inline text-[11px] text-slate-500">
                Enter — фиристодан · Shift+Enter — сатри нав
              </span>
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600/90 hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Қатъ</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSend}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  canSend
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white cursor-pointer'
                    : 'bg-[#17203F] text-slate-500 cursor-not-allowed'
                }`}
              >
                <span>Фиристодан</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
