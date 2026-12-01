import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import hljs from 'highlight.js';
import { Check, Copy, Terminal } from 'lucide-react';

interface CodeBlockProps {
  language?: string;
  code: string;
}

function highlightToReactNodes(code: string, language?: string): React.ReactNode[] {
  try {
    const validLang = language && hljs.getLanguage(language) ? language : undefined;
    const highlightedHtml = validLang
      ? hljs.highlight(code, { language: validLang, ignoreIllegals: true }).value
      : hljs.highlightAuto(code).value;

    const doc = new DOMParser().parseFromString(highlightedHtml, 'text/html');
    let keyIndex = 0;

    const walk = (node: ChildNode): React.ReactNode => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        const className = el.getAttribute('class') || undefined;
        const children = Array.from(el.childNodes).map(walk);
        return React.createElement('span', { key: `tok-${keyIndex++}`, className }, children);
      }
      return null;
    };

    return Array.from(doc.body.childNodes).map(walk);
  } catch {
    return [code];
  }
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const highlightedNodes = useMemo(() => highlightToReactNodes(code, language), [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-indigo-400/15 bg-[#070B16]">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0D1326] border-b border-indigo-400/12">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <Terminal className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-mono">{language ? language.toLowerCase() : 'code'}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-indigo-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Нусхабардории код"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">Нусха шуд</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>Нусха</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4 text-[13.5px] leading-6">
        <pre className="m-0 font-mono">
          <code className="hljs">{highlightedNodes}</code>
        </pre>
      </div>
    </div>
  );
};

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <div className="text-[15.5px] leading-[1.7] tracking-[0.005em] text-slate-100 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-xl font-semibold text-white mt-5 mb-2.5 first:mt-0">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-semibold text-white mt-5 mb-2 first:mt-0">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-blue-200 mt-4 mb-1.5 first:mt-0">{children}</h3>
          ),
          p: ({ children }) => <p className="mb-3 last:mb-0 text-slate-100/95">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-6 mb-3 space-y-1.5 text-slate-100/95">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-6 mb-3 space-y-1.5 text-slate-100/95">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 px-4 py-3 rounded-xl border border-violet-400/20 bg-violet-950/20 text-slate-200">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-5 border-indigo-400/15" />,
          a: ({ href, children }) => {
            const safeHref =
              href && (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:'))
                ? href
                : undefined;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-violet-300 underline underline-offset-4 transition-colors"
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-xl border border-indigo-400/15 bg-[#0B1021]">
              <table className="w-full text-sm text-left border-collapse tabular-nums">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#111833] border-b border-indigo-400/15 text-slate-200">{children}</thead>
          ),
          th: ({ children }) => <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{children}</th>,
          td: ({ children }) => (
            <td className="px-4 py-2.5 border-t border-indigo-400/10 text-slate-300">{children}</td>
          ),
          code: ({ className, children, ...props }) => {
            const match = /language-([\w-]+)/.exec(className || '');
            const textContent = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || textContent.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1]} code={textContent} />;
            }

            return (
              <code
                className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-400/20 text-blue-200 font-mono text-[13.5px]"
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
