import template from "@/docs/course/bot-kit/n8n-telegram-bot.json";
import { n8nTemplateFor } from "@/lib/server/bot/export";
import { loadBotByOwner } from "@/lib/server/bot/store";
import { getUser } from "@/lib/server/dal/auth";

/*
  GET /app/bot/n8n.json — шаблон n8n из набора «Забери бота с собой», в котором вместо примера
  уже стоит характер ученика (и справка с полями заявки, если они включены). Только владелец.
  Токена Telegram и ключей в файле нет: их вводят в самом n8n.
*/

export async function GET() {
  const user = await getUser();
  if (!user) return new Response("Войдите, чтобы продолжить.", { status: 401 });
  const bot = await loadBotByOwner(user.id);
  if (!bot) return new Response("Бота пока нет.", { status: 404 });

  const workflow = n8nTemplateFor(template, {
    name: bot.name,
    soul: bot.soul,
    knowledge: bot.knowledge,
    knowledgeEnabled: bot.tools.knowledge,
    leadForm: bot.tools.leadForm,
  });

  return new Response(`${JSON.stringify(workflow, null, 2)}\n`, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="n8n-bot-${bot.slug}.json"`,
      "cache-control": "no-store",
    },
  });
}
