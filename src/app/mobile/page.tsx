import { cookies } from "next/headers";

export default async function MobilePage({
  searchParams,
}: {
  searchParams?: { next?: string };
}) {
  const store = await cookies();
  const locale = store.get("NEXT_LOCALE")?.value || "ru";
  const nextPath = searchParams?.next;

  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6">
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm">
          <h1 className="text-xl font-semibold">
            {locale === "ru"
              ? "Десктоп-панель недоступна на телефоне"
              : "Desktop panel is not available on mobile"}
          </h1>
          <p className="mt-2 text-sm text-foreground/70">
            {locale === "ru"
              ? "Пожалуйста, откройте панель управления на компьютере."
              : "Please open the admin panel on a desktop device."}
          </p>
          {nextPath ? (
            <p className="mt-3 text-xs text-foreground/50">
              {locale === "ru" ? "Запрошено:" : "Requested:"} {nextPath}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
