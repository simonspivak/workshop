import { getUser } from "@/lib/server/dal/auth";
import { loadHtmlPage } from "@/lib/server/homework/submissions";

/*
  GET /hw/{id} — сданная домашка-страница (HTML, например артефакт Claude), открытая как сайт.
  Смотрят автор, ведущий его группы и админ.

  Безопасность: страницу написал ученик, в ней могут быть любые скрипты. Песочницу
  (CSP sandbox без allow-same-origin) ставит next.config.ts для /hw/:path* — заголовок из
  обработчика config перекрыл бы. Путь /hw вне платформенных маршрутов, поэтому строгая CSP
  кабинета не мешает странице подгружать библиотеки с CDN.
*/

function reply(body: BodyInit, status: number, contentType: string): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": contentType,
      "cache-control": "private, no-store",
    },
  });
}

export async function GET(_request: Request, { params }: RouteContext<"/hw/[id]">) {
  const user = await getUser();
  if (!user) return reply("Войдите на платформу, чтобы открыть эту страницу.", 401, "text/plain; charset=utf-8");
  const { id } = await params;
  const page = await loadHtmlPage(user, id);
  if (!page) return reply("Страница не найдена или у вас нет к ней доступа.", 404, "text/plain; charset=utf-8");
  return reply(page.html as Uint8Array<ArrayBuffer>, 200, "text/html; charset=utf-8");
}
