import { useEffect } from 'react';
import { useFlowStore } from '../store';
import { useDragContext } from '../context/DragContext';
import { useSwapContext } from '../context/SwapContext';

export const useReorderOnDrop = () => {
    const { draggedNodeId, isDragging, endDrag } = useDragContext();
    const { swapCandidateId, clearSwapPreview } = useSwapContext();
    const reorderNode = useFlowStore(state => state.reorderNode);

    useEffect(() => {
        if (!isDragging && draggedNodeId && swapCandidateId) {
            // Drop Happened on a candidate
            console.log(`Reorder Drop: ${draggedNodeId} -> ${swapCandidateId}`);
            // Logic to determine new index would go here or in store
            // For now just logging the intent.

            // Cleanup
            clearSwapPreview();
            endDrag(); // Should already be called but safety
        } else if (!isDragging) {
            clearSwapPreview();
        }
    }, [isDragging, draggedNodeId, swapCandidateId, clearSwapPreview, endDrag]);
};
