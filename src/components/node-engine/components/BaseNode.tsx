
import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Card, Icon, Text } from '@gravity-ui/uikit';
import { cn } from '@/lib/utils'; // Assuming you have a cn utility, if not I'll just use classNames string concats or clsx
// If cn is not available, I will use template literals.

export interface BaseNodeData {
    label: string;
    icon?: any; // Gravity UI Icon data
    description?: string;
    status?: 'default' | 'success' | 'warning' | 'error';
    [key: string]: any;
}

export interface BaseNodeProps extends NodeProps<any> { // Using any for data to be generic
    children?: React.ReactNode;
    className?: string;
    headerActions?: React.ReactNode;
}

export const BaseNode = memo(({ data, selected, children, className, headerActions }: BaseNodeProps) => {
    return (
        <Card
            className={cn(
                "min-w-[280px] border transition-all duration-200",
                "bg-surface/80 backdrop-blur-md", // Custom premium feel
                selected ? "border-[var(--ui-color-accent-main)] ring-2 ring-[var(--ui-color-accent-main-alpha-20)]" : "border-border",
                className
            )}
            view="raised" // Gravity UI raised view for better depth
        >
            {/* Standard Header */}
            <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between gap-3 bg-surface-hover/30">
                <div className="flex items-center gap-2 overflow-hidden">
                    {data.icon && (
                        <div className={cn(
                            "flex items-center justify-center w-8 h-8 rounded-lg",
                            "bg-[var(--ui-color-base-generic)] text-[var(--ui-color-text-primary)]"
                        )}>
                            <Icon data={data.icon} size={16} />
                        </div>
                    )}
                    <div className="flex flex-col overflow-hidden">
                        <Text variant="subheader-1" className="truncate font-semibold" title={data.label}>
                            {data.label}
                        </Text>
                        {data.description && (
                            <Text variant="caption-2" color="secondary" className="truncate" title={data.description}>
                                {data.description}
                            </Text>
                        )}
                    </div>
                </div>
                {headerActions && <div className="flex-shrink-0">{headerActions}</div>}
            </div>

            {/* Content Body */}
            <div className="p-4 relative">
                {children}

                {/* Handles - Positioned absolute relative to body or card? 
                    Usually handles are absolute on the node edges. 
                    Let's provide standard handles, but allow children to override or add specific ones.
                    For a BaseNode, we might just provide the container and let specific implementations add handles,
                    OR provide a configuration prop for handles. 
                    Let's assume this BaseNode is a wrapper and handles are added by the specific implementation 
                    OR we add default handles if they are generic.
                */}

                {/* Example Handles (Hidden by default unless specific logic enables them, 
                    but actually BaseNode usually just wraps content. 
                    Consumers should add <Handle /> inside specific implementations using this layout.
                    However, to be PRO-ACTIVE, let's expose specific slots or just render children.
                */}
            </div>
        </Card>
    );
});

BaseNode.displayName = 'BaseNode';
