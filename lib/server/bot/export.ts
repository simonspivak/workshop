import "server-only";
import { LEAD_FIELD_HINTS, type LeadForm } from "@/lib/server/bot/tools";

/*
  «Забери бота с собой» (docs/platform/spec.md §5, docs/course/bot-kit/README.md):
  характер, «Мой текст» и форма заявки одним текстом — для копирования и файла «Скачать характер».
*/

export function leadFormText(form: LeadForm | null): string {
  if (!form) return "";
  const fields = form.fields.map(
    (f) =>
      `- ${f.label} — ${LEAD_FIELD_HINTS[f.type]}${f.type === "choice" && f.options?.length ? `: ${f.options.join(", ")}` : ""}${
        f.required ? "" : " (по желанию)"
      }`,
  );
  return [`Форма «${form.title}»:`, ...fields].join("\n");
}

export function soulExportText(input: {
  name: string;
  soul: string;
  knowledge: string;
  knowledgeEnabled: boolean;
  leadForm: LeadForm | null;
  pageUrl: string | null;
  kitUrl: string | null;
  exportedOn: string;
}): string {
  const line = "==========";
  const parts = [`ХАРАКТЕР БОТА — ${input.name}`];
  if (input.pageUrl) parts.push(`Страница на платформе «ИИ-старт»: ${input.pageUrl}`);
  parts.push(`Скачано: ${input.exportedOn}`, "", input.soul.trim() || "(характер пока пустой)");
  if (input.knowledge.trim()) {
    parts.push(
      "",
      line,
      `МОЙ ТЕКСТ — справка для инструмента «Ответы по моему тексту»${input.knowledgeEnabled ? "" : " (на платформе выключен)"}`,
      "",
      input.knowledge.trim(),
    );
  }
  if (input.leadForm) {
    parts.push("", line, "ЗАЯВКА — что бот собирает, переспрашивает «Всё верно?» и отправляет только после «да»", "", leadFormText(input.leadForm));
  }
  parts.push(
    "",
    line,
    "Как перенести бота к себе: набор «Забери бота с собой»" + (input.kitUrl ? ` — ${input.kitUrl}` : "."),
    "Токен Telegram и ключи — только в настройках скрипта или n8n. Не в код, не в чат, не на скриншот.",
  );
  return `${parts.join("\n")}\n`;
}

// ---------- шаблон n8n с характером ученика ----------

type N8nTemplate = {
  name?: string;
  nodes: { name: string; type: string; parameters?: Record<string, unknown> }[];
  [key: string]: unknown;
};

const SETTINGS_NODE = "Настройки бота";
const NOTE_NODE = "Как запустить";

/** Текст поля soul в шаблоне n8n: характер, а следом справка и поля заявки — как бот работает на платформе. */
export function n8nSoulText(input: { soul: string; knowledge: string; knowledgeEnabled: boolean; leadForm: LeadForm | null }): string {
  const parts = [input.soul.trim()];
  if (input.knowledgeEnabled && input.knowledge.trim()) {
    parts.push(`СПРАВКА. Отвечай на вопросы только по ней. Чего в справке нет — честно скажи, что не знаешь.\n${input.knowledge.trim()}`);
  }
  if (input.leadForm) parts.push(`ЗАЯВКА. Спрашивай поля по одному.\n${leadFormText(input.leadForm)}`);
  return parts.filter(Boolean).join("\n\n");
}

/**
 * Шаблон n8n из набора «Забери бота с собой» с характером ученика вместо примера («тётя Фира»).
 * Пустой характер — шаблон остаётся с примером. Токены и ключи в файл не попадают: их вводят в n8n.
 */
export function n8nTemplateFor<T extends N8nTemplate>(
  template: T,
  bot: { name: string; soul: string; knowledge: string; knowledgeEnabled: boolean; leadForm: LeadForm | null },
): T {
  const copy = structuredClone(template);
  const soul = n8nSoulText(bot);
  if (!soul) return copy;
  const settings = copy.nodes.find((n) => n.name === SETTINGS_NODE);
  const assignments = (settings?.parameters?.assignments as { assignments?: { name: string; value: string }[] } | undefined)?.assignments;
  const field = assignments?.find((a) => a.name === "soul");
  if (!field) return copy;
  field.value = soul;
  copy.name = `Бот «${bot.name}» (курс «ИИ-старт»)`.slice(0, 120);
  const note = copy.nodes.find((n) => n.name === NOTE_NODE);
  if (note?.parameters && typeof note.parameters.content === "string") {
    note.parameters.content = note.parameters.content.replace(
      /вставь свой «характер» в поле soul и свой chat id в owner_chat_id\./,
      "твой «характер» уже стоит в поле soul. Вставь свой chat id в owner_chat_id.",
    );
  }
  return copy;
}
