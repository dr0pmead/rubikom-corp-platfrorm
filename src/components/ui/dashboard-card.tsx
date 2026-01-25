import { ReactNode } from 'react';
import { Icon as GravityIcon, type IconData } from '@gravity-ui/uikit';

interface DashboardCardProps {
    title: string;
    description?: string;
    icon?: IconData;
    children?: ReactNode;
    action?: ReactNode;
    className?: string;
}

export function DashboardCard({
    title,
    description,
    icon,
    children,
    action,
    className = ''
}: DashboardCardProps) {
    return (
        <div
            className={`
                bg-surface rounded-3xl p-8 
                transition-all duration-300 ease-out
                hover:shadow-lg hover:-translate-y-1
                ${className}
            `}
            style={{ boxShadow: 'var(--shadow-md)' }}
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
                <div className="flex items-start gap-4">
                    {icon && (
                        <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-brand-red/10 flex items-center justify-center">
                            <GravityIcon data={icon} size={24} className="text-brand-red" />
                        </div>
                    )}
                    <div>
                        <h3 className="text-lg font-semibold text-foreground leading-tight">{title}</h3>
                        {description && (
                            <p className="text-sm text-muted mt-2 leading-relaxed">{description}</p>
                        )}
                    </div>
                </div>
                {action && <div className="flex-shrink-0">{action}</div>}
            </div>

            {/* Content */}
            {children && <div className="mt-6">{children}</div>}
        </div>
    );
}

interface StatCardProps {
    label: string;
    value: string | number;
    icon?: IconData;
    trend?: {
        value: string;
        positive: boolean;
    };
    className?: string;
}

export function StatCard({ label, value, icon, trend, className = '' }: StatCardProps) {
    return (
        <div
            className={`
                bg-surface rounded-3xl p-6
                transition-all duration-300 ease-out
                hover:shadow-lg hover:-translate-y-1
                ${className}
            `}
            style={{ boxShadow: 'var(--shadow-md)' }}
        >
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <p className="text-sm text-muted mb-2 font-medium">{label}</p>
                    <p className="text-3xl font-bold text-foreground tracking-tight">{value}</p>
                    {trend && (
                        <p className={`text-sm mt-3 font-medium ${trend.positive ? 'text-success' : 'text-destructive'}`}>
                            {trend.positive ? '↑' : '↓'} {trend.value}
                        </p>
                    )}
                </div>
                {icon && (
                    <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-brand-red/10 flex items-center justify-center">
                        <GravityIcon data={icon} size={28} className="text-brand-red" />
                    </div>
                )}
            </div>
        </div>
    );
}
