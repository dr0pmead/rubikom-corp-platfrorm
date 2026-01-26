'use client';

import React, { createContext, useContext } from 'react';

interface DragContextValue {
    isDragging: boolean;
    draggedNodeId: string | null;
    dragOrigin: 'canvas' | 'sidebar' | null;
}

const DragContext = createContext<DragContextValue>({
    isDragging: false,
    draggedNodeId: null,
    dragOrigin: null
});

export const useDragContext = () => useContext(DragContext);

export const DragContextProvider = DragContext.Provider;
