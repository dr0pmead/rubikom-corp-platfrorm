"use client";

export function UsersList() {
    const users = [
        { name: 'Админ', initials: 'АД', online: true },
        { name: 'Иван Иванов', initials: 'ИИ', online: true },
        { name: 'Мария Петрова', initials: 'МП', online: false },
        { name: 'Алексей Сидоров', initials: 'АС', online: true },
        { name: 'Елена Смирнова', initials: 'ЕС', online: false },
    ];

    return (
        <div className="flex flex-col items-center gap-2 p-2">
            {users.map((user, index) => (
                <div key={index} className="relative">
                    <div
                        className="w-8 h-8 rounded-full bg-brand-red/10 flex items-center justify-center cursor-pointer hover:bg-brand-red/20 transition-colors"
                        title={user.name}
                    >
                        <span className="text-xs font-semibold text-brand-red">{user.initials}</span>
                    </div>
                    {user.online && (
                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-success rounded-full border-2 border-surface"></div>
                    )}
                </div>
            ))}
        </div>
    );
}
