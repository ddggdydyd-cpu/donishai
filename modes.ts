import type { AssistantMode, TranslationConfig } from '../types/chat';

export interface PromptStarter {
  title: string;
  prompt: string;
}

export interface ModeMeta {
  id: AssistantMode;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
  placeholder: string;
  starters: PromptStarter[];
}

export const MODE_METADATA: Record<AssistantMode, ModeMeta> = {
  chat: {
    id: 'chat',
    label: 'Суҳбат',
    shortLabel: 'Суҳбат',
    headline: 'Чӣ гуна метавонам ба шумо кӯмак кунам?',
    description: 'Савол диҳед, андеша мубодила кунед ё матну нақшаҳоро бо забони тоҷикӣ омода созед.',
    placeholder: 'Саволи худро бо забони тоҷикӣ нависед...',
    starters: [
      {
        title: 'Нақшаи сафар ба Бадахшон',
        prompt: 'Барои сафари 5-рӯза ба Помир ва Бадахшон як нақшаи ҷолибу амалӣ тартиб деҳ.',
      },
      {
        title: 'Мактуби расмии корӣ',
        prompt: 'Як мактуби расмии тоҷикӣ барои пешниҳоди ҳамкорӣ ба шарики тиҷоратӣ навис.',
      },
      {
        title: 'Маслиҳати идоракунии вақт',
        prompt: 'Кадом усулҳои муосири идоракунии вақт барои баланд бардоштани самаранокӣ беҳтаранд?',
      },
      {
        title: 'Таърихи тамаддуни Сомониён',
        prompt: 'Дар бораи дастовардҳои илмӣ ва фарҳангии давраи Сомониён мухтасар нақл кун.',
      },
    ],
  },
  translate: {
    id: 'translate',
    label: 'Тарҷума',
    shortLabel: 'Тарҷума',
    headline: 'Тарҷумаи дақиқ ва равони матнҳо',
    description: 'Матнро ворид кунед ё тасвири ҳуҷҷатро замима намоед — тарҷумаи табиӣ ва адабӣ гиред.',
    placeholder: 'Матнро барои тарҷума дар ин ҷо ворид кунед...',
    starters: [
      {
        title: 'Аз англисӣ ба тоҷикӣ',
        prompt:
          'Ин матнро ба тоҷикӣ тарҷума кун: "Artificial intelligence is transforming education by making personalized learning accessible to every student."',
      },
      {
        title: 'Аз тоҷикӣ ба англисӣ',
        prompt:
          'Ин ҷумларо ба англисии расмӣ тарҷума кун: "Мо омодаем дар лоиҳаҳои инноватсионӣ ва рушди технологияҳои рақамӣ ҳамкорӣ намоем."',
      },
      {
        title: 'Аз русӣ ба тоҷикӣ',
        prompt:
          'Ин матнро ба тоҷикии равон тарҷума кун: "Системный подход к обучению позволяет быстрее освоить сложные профессиональные навыки."',
      },
      {
        title: 'Тарҷума бо тавзеҳи вожаҳо',
        prompt:
          'Ибораи "Break a leg" ва "Piece of cake"-ро ба тоҷикӣ тарҷума карда, маънои маҷозии онҳоро шарҳ деҳ.',
      },
    ],
  },
  learn: {
    id: 'learn',
    label: 'Омӯзиш',
    shortLabel: 'Омӯзиш',
    headline: 'Мавзӯъҳои илмӣ ва таълимиро осон омӯзед',
    description: 'Шарҳи зина ба зина, мисолҳои зинда ва саволҳои санҷишӣ барои дониши устувор.',
    placeholder: 'Кадом мавзӯъ ё мафҳумро омӯхтан мехоҳед?',
    starters: [
      {
        title: 'Асосҳои зеҳни сунъӣ',
        prompt: 'Шабакаҳои нейронии сунъӣ чӣ гуна кор мекунанд? Ба таври сода ва бо мисол фаҳмон.',
      },
      {
        title: 'Грамматикаи забони англисӣ',
        prompt: 'Фарқи байни Present Perfect ва Past Simple-ро бо мисолҳо ва машқи кӯтоҳ шарҳ деҳ.',
      },
      {
        title: 'Қонунҳои физикаи Нютон',
        prompt: 'Се қонуни ҳаракати Нютонро бо мисолҳои ҳаёти рӯзмарра фаҳмон.',
      },
      {
        title: 'Омодагӣ ба мусоҳибаи корӣ',
        prompt: 'Барои мусоҳибаи кории барномасоз 5 саволи муҳимро бо намунаи ҷавоби дуруст омода кун.',
      },
    ],
  },
  code: {
    id: 'code',
    label: 'Навиштани код',
    shortLabel: 'Код',
    headline: 'Меъморӣ, навиштани код ва ислоҳи хатоҳо',
    description: 'Коди тоза, таҳлили алгоритмҳо ва ҳалли масъалаҳои техникӣ бо шарҳи тоҷикӣ.',
    placeholder: 'Вазифаи барномасозӣ ё коди хатодори худро нависед...',
    starters: [
      {
        title: 'Компоненти React бо TypeScript',
        prompt: 'Барои ҷадвали корбарон бо ҷустуҷӯ ва саҳифабандӣ як компоненти тозаи React + TypeScript навис.',
      },
      {
        title: 'API бо Python FastAPI',
        prompt: 'Намунаи REST API барои сабти ном ва тасдиқи корбар бо Python (FastAPI) навис ва фаҳмон.',
      },
      {
        title: 'Дархости мураккаби SQL',
        prompt: 'Дар PostgreSQL дархости SQL навис, ки 5 маҳсулоти серхаридорро дар 30 рӯзи охир нишон диҳад.',
      },
      {
        title: 'Таҳлил ва суръатбахшии алгоритм',
        prompt: 'Алгоритми Binary Search-ро дар JavaScript навис ва мураккабии вақтии онро (Big O) фаҳмон.',
      },
    ],
  },
};

export const MODE_ORDER: AssistantMode[] = ['chat', 'translate', 'learn', 'code'];

export const TRANSLATION_LANGUAGES: string[] = [
  'Худкор',
  'Тоҷикӣ',
  'Англисӣ',
  'Русӣ',
  'Форсӣ',
  'Арабӣ',
  'Туркӣ',
  'Олмонӣ',
  'Фаронсавӣ',
  'Чинӣ',
];

export const TARGET_LANGUAGES: string[] = TRANSLATION_LANGUAGES.filter((l) => l !== 'Худкор');

export const DEFAULT_TRANSLATION_CONFIG: TranslationConfig = {
  sourceLang: 'Худкор',
  targetLang: 'Тоҷикӣ',
  style: 'natural',
};
