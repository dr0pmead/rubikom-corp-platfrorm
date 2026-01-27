import React, { createContext, useContext, useState } from 'react';

interface DragState {
    isDragging: boolean;
    draggedNodeId: string | null;
    dragOrigin: { x: number; y: number } | null;
}

interface DragContextType extends DragState {
    startDrag: (nodeId: string, origin: { x: number; y: number }) => void;
    endDrag: () => void;
}

const DragContext = createContext<DragContextType | undefined>(undefined);

export const DragProvider = ({ children }: { children: React.ReactNode }) => {
    const [state, setState] = useState<DragState>({
        isDragging: false,
        draggedNodeId: null,
        dragOrigin: null
    });

    const startDrag = (nodeId: string, origin: { x: number; y: number }) => {
        setState({
            isDragging: true,
            draggedNodeId: nodeId,
            dragOrigin: origin
        });
    };

    const endDrag = () => {
        setState({
            isDragging: false,
            draggedNodeId: null,
            dragOrigin: null
        });
    };

    return (
        <DragContext.Provider value={{ ...state, startDrag, endDrag }}>
            {children}
        </DragContext.Provider>
    );
};

export const useDragContext = () => {
    const context = useContext(DragContext);
    // Optional: Return default if no provider, or throw error.
    // For now, return safe default to allow partial usage.
    if (!context) {
        return {
            isDragging: false,
            draggedNodeId: null,
            dragOrigin: null,
            startDrag: () => { },
            endDrag: () => { }
        };
    }
    return context;
};
