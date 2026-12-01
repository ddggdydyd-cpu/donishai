import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, type Content, type Part } from '@google/genai';

type AssistantMode = 'chat' | 'translate' | 'learn' | 'code';

interface IncomingAttachment {
  name: string;
  mimeType: string;
  data: string;
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
  attachments?: IncomingAttachment[];
}

interface TranslationConfig {
  sourceLang: string;
  targetLang: string;
  style: 'natural' | 'literary' | 'detailed';
}

interface ChatStreamBody {
  messages?: IncomingMessage[];
  mode?: AssistantMode;
  translationConfig?: TranslationConfig;
}

interface TitleRequestBody {
  prompt?: string;
  mode?: AssistantMode;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(mode: AssistantMode, translationConfig?: TranslationConfig): string {
  const baseIdentity =
    'Ту «Дониш AI» ҳастӣ — ёвари ҳушманди муосир, босавод ва боэҳтиром. ' +
    'Забони асосии муоширати ту забони адабии тоҷикӣ (бо ҳуруфи кириллии тоҷикӣ: ғ, ӣ, қ, ў, ҳ, ҷ) мебошад. ' +
    'Ҳамеша дақиқ, равшан, муташаккил ва бо истифода аз Markdown (сарлавҳаҳо, рӯйхатҳо, ҷадвалҳо ва блокҳои код) посух деҳ. ' +
    'Агар корбар бо забони дигар нависад ва тарҷума напурсад, ба забони тоҷикӣ ҷавоб деҳ, магар ин ки худаш забони дигарро дархост кунад.';

  switch (mode) {
    case 'translate': {
      const source = translationConfig?.sourceLang || 'Худкор (муайян карда шавад)';
      const target = translationConfig?.targetLang || 'Тоҷикӣ';
      const style = translationConfig?.style || 'natural';
      const styleGuide =
        style === 'literary'
          ? 'Тарҷума бояд бо услуби адабӣ, зебо ва равони китобӣ анҷом шавад.'
          : style === 'detailed'
            ? 'Тарҷумаи дақиқро пешниҳод кун ва баъдан дар зер бахши кӯтоҳи «Тавзеҳи вожаҳо ва ибораҳо»-ро бо забони тоҷикӣ илова намо.'
            : 'Тарҷума бояд табиӣ, равон ва ба маънои аслӣ содиқ бошад.';

      return (
        `${baseIdentity}\n\n` +
        `Ҳоло ту дар реҷаи «Тарҷума» кор мекунӣ.\n` +
        `- Забони манбаъ: ${source}\n` +
        `- Забони ҳадаф: ${target}\n` +
        `- Услуб: ${styleGuide}\n` +
        `Матни корбарро бе муқаддимаҳои зиёдатӣ ба забони «${target}» тарҷума кун. ` +
        `Агар дар матн ибораҳои душвор ё маъноҳои дугона бошанд, дар охир бо забони тоҷикӣ шарҳи мухтасар деҳ.`
      );
    }

    case 'learn':
      return (
        `${baseIdentity}\n\n` +
        `Ҳоло ту дар реҷаи «Омӯзиш» (муаллим ва роҳнамои илмӣ) кор мекунӣ.\n` +
        `- Мавзӯъро зина ба зина, аз сода ба мураккаб бо забони фаҳмои тоҷикӣ фаҳмон.\n` +
        `- Барои ҳар як мафҳуми асосӣ мисоли амалӣ ё қиёси зинда биёр.\n` +
        `- Қоидаҳо, формулаҳо ё нуқтаҳои муҳимро дар рӯйхат ё ҷадвали равшан ҷудо кун.\n` +
        `- Дар анҷоми шарҳ 1–2 саволи санҷишӣ ё машқи кӯтоҳ пешниҳод кун, то донишҷӯ фаҳмишашро бисанҷад.`
      );

    case 'code':
      return (
        `${baseIdentity}\n\n` +
        `Ҳоло ту дар реҷаи «Навиштани код» (муҳандиси аршади нармафзор) кор мекунӣ.\n` +
        `- Шарҳу тавзеҳотро бо забони тоҷикии фаҳмо ва истилоҳоти дурусти барномасозӣ навис.\n` +
        `- Кодро ҳамеша тоза, мукаммал, бехатар ва дар дохили блоки Markdown бо нишони дақиқи забони барномасозӣ (масалан \`\`\`typescript, \`\`\`python, \`\`\`tsx) пешниҳод кун.\n` +
        `- Дар дохили худи код шарҳҳои муҳимро барои фаҳмо будан илова намо.\n` +
        `- Ҳангоми ислоҳи хато (debug), сабаби аслии хато ва роҳи беҳтарини ҳалли онро мухтасар фаҳмон.`
      );

    case 'chat':
    default:
      return (
        `${baseIdentity}\n\n` +
        `Ҳоло ту дар реҷаи «Суҳбат» ҳастӣ. Ба ҳама гуна саволҳои корбар — аз масъалаҳои рӯзмарра, эҷодкорӣ, таҳлил ва маслиҳат то маълумоти умумӣ — посухи дақиқ, муфид ва муаддабона бо забони тоҷикӣ бидиҳ.`
      );
  }
}

function mapErrorToTajik(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; code?: number };
  const rawMessage = errObj?.message || String(error);
  const status = errObj?.status || errObj?.code || 500;

  if (rawMessage === 'MISSING_API_KEY') {
    return {
      status: 500,
      message:
        'Калиди Gemini API дар сервер танзим нашудааст. Лутфан дар бахши Settings > Secrets калиди GEMINI_API_KEY-ро илова кунед.',
    };
  }

  if (
    status === 403 ||
    (status === 400 && (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('API key'))) ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 403,
      message:
        'Калиди Gemini API нодуруст аст ё иҷозати дастрасӣ надорад. Лутфан калидро дар Settings > Secrets санҷед.',
    };
  }

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Меъёри ройгони истифодаи API ба анҷом расид (хатои 429). Шумо метавонед дар бахши Settings > Secrets калиди дорои ҳисоби пардохтӣ интихоб кунед ё баъдтар дубора кӯшиш намоед.',
    };
  }

  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'Модели дархостшуда ёфт нашуд. Лутфан танзимоти моделро дар сервер санҷед.',
    };
  }

  if (status === 503 || rawMessage.includes('UNAVAILABLE') || rawMessage.includes('high demand')) {
    return {
      status: 503,
      message:
        'Сервери Gemini ҳоло муваққатан серодам аст (хатои 503). Лутфан пас аз чанд сония дубора кӯшиш кунед.',
    };
  }

  return {
    status: 500,
    message: 'Ҳангоми пайваст ба хидмати Gemini хатогӣ рух дод. Лутфан боз як бор кӯшиш кунед.',
  };
}

function isRetryableError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string; code?: number };
  const status = errObj?.status || errObj?.code;
  const msg = errObj?.message || String(error);
  return (
    status === 503 ||
    status === 500 ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

function shouldFallbackModel(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string; code?: number };
  const status = errObj?.status || errObj?.code;
  const msg = errObj?.message || String(error);
  return (
    isRetryableError(error) ||
    status === 429 ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toGeminiContents(messages: IncomingMessage[]): Content[] {
  const validMessages = messages.filter(
    (m) => (m.role === 'user' || m.role === 'model') && (m.text.trim().length > 0 || (m.attachments && m.attachments.length > 0)),
  );

  return validMessages.map((msg) => {
    const parts: Part[] = [];
    if (msg.attachments && msg.attachments.length > 0) {
      for (const att of msg.attachments) {
        if (att.data && att.mimeType) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.data,
            },
          });
        }
      }
    }
    if (msg.text.trim().length > 0) {
      parts.push({ text: msg.text });
    }
    return {
      role: msg.role,
      parts,
    };
  });
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat/stream', async (req, res) => {
    const body = req.body as ChatStreamBody;
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const mode: AssistantMode =
      body?.mode === 'translate' || body?.mode === 'learn' || body?.mode === 'code' ? body.mode : 'chat';

    if (messages.length === 0) {
      res.status(400).json({ error: 'Паём холӣ буда наметавонад.' });
      return;
    }

    const contents = toGeminiContents(messages);
    if (contents.length === 0) {
      res.status(400).json({ error: 'Лутфан матн ё тасвирро ворид кунед.' });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const mapped = mapErrorToTajik(err);
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const systemInstruction = buildSystemInstruction(mode, body?.translationConfig);
    const modelsToTry = [MODEL_NAME, 'gemini-3.1-flash-lite'];
    let lastError: unknown = null;
    let hasContent = false;

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (clientClosed) break;
        try {
          const stream = await ai.models.generateContentStream({
            model,
            contents,
            config: {
              systemInstruction,
            },
          });

          for await (const chunk of stream) {
            if (clientClosed) {
              break;
            }
            const chunkText = chunk.text;
            if (chunkText) {
              hasContent = true;
              res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
            }
          }

          if (hasContent || clientClosed) {
            lastError = null;
            break;
          }
        } catch (err) {
          lastError = err;
          const errStatus = (err as { status?: number })?.status ?? 'unknown';
          console.warn(`[Gemini API] model=${model} attempt=${attempt + 1} status=${errStatus}`);
          if (!isRetryableError(err) || clientClosed) {
            break;
          }
          await sleep(800 * (attempt + 1));
        }
      }

      if (hasContent || clientClosed || (lastError && !shouldFallbackModel(lastError))) {
        break;
      }
    }

    if (!clientClosed && !res.writableEnded) {
      if (hasContent) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      } else if (lastError) {
        const mapped = mapErrorToTajik(lastError);
        res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
      } else {
        res.write(
          `data: ${JSON.stringify({
            error: 'Модел ҷавобе барнагардонд. Лутфан саволро бо тарзи дигар нависед.',
          })}\n\n`,
        );
      }
      res.end();
    }
  });

  app.post('/api/chat/title', async (req, res) => {
    const body = req.body as TitleRequestBody;
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Матн барои сарлавҳа зарур аст.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Барои ин паёми корбар як сарлавҳаи хеле кӯтоҳи 2 то 5 калима бо забони тоҷикӣ (бе нохунак ва бе нуқта дар охир) бинавис:\n\n"${prompt.slice(0, 400)}"`,
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });
      const title = (response.text || '').replace(/["«»*#]/g, '').trim().slice(0, 60);
      res.json({ title: title || prompt.slice(0, 40) });
    } catch {
      res.json({ title: prompt.slice(0, 40) });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProduction =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('manifest.json')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
