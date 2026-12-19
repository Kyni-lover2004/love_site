// Keep the editor open when a write fails.
export async function albumRequest(url: string, init?: RequestInit) {
  try {
    const response = await fetch(url, init);
    if (!response.ok && init?.method) {
      const body = await response.clone().json().catch(() => null);
      window.alert(body?.error || "Не удалось сохранить изменения. Попробуй ещё раз.");
    }
    return response;
  } catch {
    if (init?.method) window.alert("Нет связи с альбомом. Проверь соединение и повтори попытку.");
    return Response.error();
  }
}
