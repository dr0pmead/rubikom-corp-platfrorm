import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';
import { LayoutAnchor } from '../../engine/LayoutEngine.types';

interface AnchorLayerProps {
    anchors: LayoutAnchor[];
    onSlotClick?: (anchor: LayoutAnchor) => void;
}

export const AnchorLayer = ({ anchors, onSlotClick }: AnchorLayerProps) => {
    // Filter only interactive anchors?
    // 'root' is not interactive usually.
    // 'value-anchor' connects bus to content, also not usually interactive for insertion (unless "Add Node Before").
    // 'branch-start' is definitely a slot if empty? 
    // Wait, we explicitly added 'slot' anchors.
    // So distinct interactables are Type === 'slot'.

    // For now, let's visualize 'slot' types as "+".
    // And visualize others as small debug dots if DEBUG mode (which user suggested).

    // For MVP User Request: "Anchor Layer (interactions)".
    // Let's render 'slot' anchors as primary dropzones.

    // DEBUG MODE (Hardcoded for now, or passed via props)
    const DEBUG = true;

    const slotAnchors = anchors.filter(a => a.type === 'slot');
    const debugAnchors = anchors.filter(a => a.type !== 'slot');

    return (
        <div className="absolute inset-0 pointer-events-none z-20">
            {/* SLOTS (Interactive) */}
            {slotAnchors.map(anchor => (
                <div
                    key={anchor.id}
                    className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                    style={{
                        left: anchor.x,
                        top: anchor.y,
                        width: 40, // Larger hit area
                        height: 40
                    }}
                    onClick={(e) => {
                        e.stopPropagation();
                        // console.log('Open Insert Menu @', anchor.id);
                        onSlotClick?.(anchor);
                    }}
                >
                    {/* Visual Dot: Hidden by default, shown on hover (group-hover) */}
                    <div className={cn(
                        "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
                        "w-5 h-5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 shadow-sm flex items-center justify-center text-zinc-400",
                        "opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-110 transition-all duration-200",
                        // In Debug mode, show slots always but dimmed
                        DEBUG && "opacity-40 scale-90"
                    )}>
                        <Plus size={10} strokeWidth={3} />
                    </div>
                </div>
            ))}

            {/* DEBUG ANCHORS (Non-interactive visual aid) */}
            {DEBUG && debugAnchors.map(anchor => (
                <div
                    key={anchor.id}
                    className="absolute w-1.5 h-1.5 bg-red-400/50 rounded-full transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    style={{
                        left: anchor.x,
                        top: anchor.y
                    }}
                    title={`${anchor.id} (${anchor.type})`}
                />
            ))}
        </div>
    );
};
