import { Icon, type IconData } from '@gravity-ui/uikit';

interface ActivityFeedItemProps {
    icon: IconData;
    title: string;
    description: string;
    timestamp: string;
    type?: 'create' | 'update' | 'delete' | 'info';
    userAvatar?: {
        initials: string;
        name: string;
    };
}

export function ActivityFeedItem({
    icon,
    title,
    description,
    timestamp,
    type = 'info',
    userAvatar
}: ActivityFeedItemProps) {
    const typeColors = {
        create: 'text-success',
        update: 'text-info',
        delete: 'text-destructive',
        info: 'text-foreground'
    };

    return (
        <div
            className="flex items-start gap-4 p-6 bg-surface rounded-2xl transition-all duration-300 ease-out hover:shadow-lg hover:-translate-y-0.5"
            style={{ boxShadow: 'var(--shadow-sm)' }}
        >
            {/* Icon or Avatar */}
            <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-background flex items-center justify-center ${typeColors[type]}`}>
                {userAvatar ? (
                    <div className="w-full h-full rounded-xl bg-brand-red/10 flex items-center justify-center" title={userAvatar.name}>
                        <span className="text-sm font-semibold text-brand-red">{userAvatar.initials}</span>
                    </div>
                ) : (
                    <Icon data={icon} size={22} />
                )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-foreground leading-snug">{title}</h4>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">{description}</p>
                <p className="text-xs text-muted mt-2">{timestamp}</p>
            </div>
        </div>
    );
}

interface ActivityFeedProps {
    items: ActivityFeedItemProps[];
}

export function ActivityFeed({ items }: ActivityFeedProps) {
    return (
        <div className="space-y-4">
            {items.map((item, index) => (
                <ActivityFeedItem key={index} {...item} />
            ))}
        </div>
    );
}
