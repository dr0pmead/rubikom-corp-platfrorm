
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutAnchor } from '../engine/LayoutEngine.types';
import { PreviewState, InteractionState } from '../engine/InteractionEngine.types';

interface InteractionLayerProps {
    anchors: LayoutAnchor[];
    interactionState: InteractionState;
    previewState: PreviewState;
    onSlotClick?: (e: React.MouseEvent, slot: LayoutAnchor) => void;
    activeSlotId?: string;
}

export const InteractionLayer: React.FC<InteractionLayerProps> = ({
    anchors,
    interactionState,
    previewState,
    onSlotClick,
    activeSlotId
}) => {
    // User Request: Slots should be initially visible (always)
    // const isDragging = interactionState.mode === 'DRAGGING_NODE' || interactionState.mode === 'DRAGGING_PALETTE';

    // Filter for interactive slots
    const slots = anchors.filter(a => a.type === 'slot' || a.type === 'merge' || (a.meta as any)?.isInteractive);

    return (
        <div className="absolute inset-0 pointer-events-none z-30">
            <AnimatePresence>
                {slots.map(slot => { // Always render slots
                    const isActive = slot.id === previewState.activeSlotId || slot.id === activeSlotId;

                    return (
                        <motion.div
                            key={slot.id}
                            initial={{ scale: 1, opacity: 1 }}
                            animate={{
                                scale: isActive ? 1.5 : 1,
                                opacity: 1,
                                backgroundColor: isActive ? '#3b82f6' : '#E4E4E7', // Blue if active, Zinc-200 if idle (Visible Dot)
                                border: '2px solid #fff' // White border for clean look on lines
                            }}
                            whileHover={{
                                scale: 1.3,
                                backgroundColor: '#3b82f6',
                                transition: { duration: 0.1 }
                            }}
                            exit={{ scale: 0, opacity: 0 }}
                            className="absolute rounded-full -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-colors duration-200 shadow-sm cursor-pointer pointer-events-auto"
                            style={{
                                left: slot.x || 0,
                                top: slot.y || 0,
                                width: 10, // Slightly smaller base size
                                height: 10,
                                zIndex: 30
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                onSlotClick?.(e, slot);
                            }}
                        >
                            {/* Optional: Larger hit area (invisible) if needed, but hit-testing is logic-based now. 
                                 This is purely visual feedback. */}
                            {isActive && (
                                <motion.div
                                    // layoutId="active-slot-ring" // REMOVED: Prevent "Flying" from previous position
                                    initial={{ scale: 1.2, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 0.5 }}
                                    className="absolute inset-[-4px] rounded-full border-2 border-blue-400 opacity-50"
                                    transition={{ duration: 0.2 }}
                                />
                            )}
                        </motion.div>
                    );
                })}
            </AnimatePresence>

            {/* Debug: Visualize all anchors if needed */}
            {/* anchors.map(a => <div key={a.id} className="absolute w-1 h-1 bg-red-500" style={{ left: a.x, top: a.y }} />) */}
        </div>
    );
};
