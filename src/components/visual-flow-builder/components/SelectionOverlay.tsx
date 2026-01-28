import React from 'react';
import { motion } from 'framer-motion';

interface SelectionBox {
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
}

interface SelectionOverlayProps {
    selectionBox: SelectionBox | null | undefined;
    isActive: boolean;
}

export const SelectionOverlay = ({ selectionBox, isActive }: SelectionOverlayProps) => {
    if (!isActive || !selectionBox) return null;

    const left = Math.min(selectionBox.startX, selectionBox.currentX);
    const top = Math.min(selectionBox.startY, selectionBox.currentY);
    const width = Math.abs(selectionBox.currentX - selectionBox.startX);
    const height = Math.abs(selectionBox.currentY - selectionBox.startY);

    return (
        <motion.div
            className="absolute bg-blue-500/10 border border-blue-500 z-[100] pointer-events-none"
            style={{
                left,
                top,
                width,
                height,
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        />
    );
};
