import { getCurrentUser, isUsingDefaultPassword } from "@/lib/auth";
import { isTelegramConfigured } from "@/lib/notifications";
import { getStorageBackend } from "@/lib/storage";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const userId = await getCurrentUser();
  const storageBackend = getStorageBackend();
  const telegramConfigured = isTelegramConfigured();
  const isDefaultPassword = userId
    ? await isUsingDefaultPassword(userId)
    : false;

  return (
    <AppShell
      initialUser={userId}
      initialIsDefaultPassword={isDefaultPassword}
      storageBackend={storageBackend}
      telegramConfigured={telegramConfigured}
    />
  );
}
