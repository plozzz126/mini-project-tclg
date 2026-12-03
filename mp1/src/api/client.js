import { readCache, writeCache } from "../lib/storage";

export async function request(
  endpoint,
  params,
  { signal, fresh = false, validate = () => true } = {},
) {
  const url = `${endpoint}?${new URLSearchParams(params)}`;
  const cached = !fresh && readCache(url);
  if (cached && validate(cached.data)) return { ...cached, fromCache: true };
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 15_000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok)
      throw new Error(
        response.status === 429
          ? "Слишком много запросов. Попробуйте через минуту."
          : `Сервис временно недоступен (HTTP ${response.status}).`,
      );
    const data = await response.json();
    if (data.error || !validate(data))
      throw new Error("Сервис вернул неполные данные. Попробуйте обновить.");
    const savedAt = Date.now();
    writeCache(url, data, savedAt);
    return { data, savedAt, fromCache: false };
  } catch (error) {
    if (timedOut)
      throw new Error("Сервис не ответил за 15 секунд. Повторите запрос.");
    if (error.name === "AbortError") throw error;
    if (error instanceof TypeError)
      throw new Error(
        "Не удалось подключиться. Проверьте интернет и повторите запрос.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
