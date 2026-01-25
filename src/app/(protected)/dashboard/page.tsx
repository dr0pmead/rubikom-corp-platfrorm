export default async function DashboardPage() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-foreground mb-2">
          Добро пожаловать в RPlus Admin
        </h1>
        <p className="text-foreground/60">
          Выберите раздел в меню слева
        </p>
      </div>
    </div>
  );
}
