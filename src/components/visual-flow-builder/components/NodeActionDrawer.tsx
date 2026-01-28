import { Button, Icon } from '@gravity-ui/uikit';
import { Minus, Square, Xmark, GripHorizontal, Gear } from '@gravity-ui/icons';
import { cn } from '@/lib/utils';
import { useFlowStore } from '../store';
import { motion, Variants } from 'framer-motion';

interface NodeActionDrawerProps {
    nodeId: string;
    width: number; // To match node width
    canCollapse?: boolean;
    isCollapsed?: boolean;
    showDelete?: boolean;
    onDelete?: (id: string) => void;
    showSettings?: boolean;
    onOpenSettings?: (id: string) => void;
}

const drawerVariants: Variants = {
    idle: {
        y: 12, // Tucked deeper
        opacity: 0,
        transition: { duration: 0.2, type: "tween", ease: "easeInOut" }
    },
    hover: {
        y: -34, // Slide out more (taller height + clearance)
        opacity: 1,
        transition: { type: "spring", stiffness: 350, damping: 22, mass: 0.8 }
    }
};

export const NodeActionDrawer = ({
    nodeId,
    width,
    canCollapse,
    isCollapsed,
    showDelete,
    onDelete,
    showSettings,
    onOpenSettings
}: NodeActionDrawerProps) => {

    return (
        <motion.div
            className={cn(
                "absolute top-0 left-0 right-0 mx-auto -z-10",
                "h-[42px]", // Taller (42px)
                "flex items-center justify-between px-3 pb-2 pt-1.5",
                "bg-[var(--surface-muted)] rounded-t-[12px]", // No border, larger radius

                // DRAG BEHAVIOR: 
                // The whole bar is a handle, but we also have a visual grip
                "drag-handle cursor-grab active:cursor-grabbing"
            )}
            style={{ width: width - 24 }} // Narrower: 12px padding each side
            variants={drawerVariants}
        // Parent controls the state via "whileHover" propagation
        >
            {/* LEFT: Drag Handle Icon */}
            <div className="flex items-center justify-center opacity-50 pl-1">
                <Icon data={GripHorizontal} size={14} />
            </div>

            {/* RIGHT: Actions */}
            <div className="flex items-center gap-1">
                {/* Collapse / Expand */}
                {canCollapse && (
                    <Button
                        view="flat"
                        size="xs"
                        className="!w-6 !h-6 !p-0 rounded flex items-center justify-center text-[var(--flow-node-text-secondary)] hover:text-[var(--flow-node-text-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        onPointerDown={(e) => e.stopPropagation()} // Stop Drag
                        onClick={(e) => {
                            useFlowStore.getState().toggleCollapse(nodeId);
                        }}
                    >
                        <Icon data={isCollapsed ? Square : Minus} size={14} />
                    </Button>
                )}

                {/* Settings */}
                {showSettings && (
                    <Button
                        view="flat"
                        size="xs"
                        className="!w-6 !h-6 !p-0 rounded flex items-center justify-center text-[var(--flow-node-text-secondary)] hover:text-[var(--flow-node-text-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        onPointerDown={(e) => e.stopPropagation()} // Stop Drag
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpenSettings?.(nodeId);
                        }}
                    >
                        <Icon data={Gear} size={14} />
                    </Button>
                )}

                {/* Delete */}
                {showDelete && (
                    <Button
                        view="flat"
                        size="xs"
                        className="!w-6 !h-6 !p-0 rounded flex items-center justify-center text-[var(--flow-node-text-secondary)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        onPointerDown={(e) => e.stopPropagation()} // Stop Drag
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete?.(nodeId);
                        }}
                    >
                        <Icon data={Xmark} size={14} />
                    </Button>
                )}
            </div>
        </motion.div>
    );
};
