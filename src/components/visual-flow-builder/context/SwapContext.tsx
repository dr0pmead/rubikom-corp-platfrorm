import React, { createContext, useContext, useState } from 'react';

interface SwapState {
    swapCandidateId: string | null;
    isSwapActive: boolean;
}

interface SwapContextType extends SwapState {
    updateSwapPreview: (targetNodeId: string | null) => void;
    clearSwapPreview: () => void;
}

const SwapContext = createContext<SwapContextType | undefined>(undefined);

export const SwapProvider = ({ children }: { children: React.ReactNode }) => {
    const [state, setState] = useState<SwapState>({
        swapCandidateId: null,
        isSwapActive: false
    });

    const updateSwapPreview = (targetNodeId: string | null) => {
        if (targetNodeId === state.swapCandidateId) return;
        setState({
            swapCandidateId: targetNodeId,
            isSwapActive: !!targetNodeId
        });
    };

    const clearSwapPreview = () => {
        setState({
            swapCandidateId: null,
            isSwapActive: false
        });
    };

    return (
        <SwapContext.Provider value={{ ...state, updateSwapPreview, clearSwapPreview }}>
            {children}
        </SwapContext.Provider>
    );
};

export const useSwapContext = () => {
    const context = useContext(SwapContext);
    if (!context) {
        return {
            swapCandidateId: null,
            isSwapActive: false,
            updateSwapPreview: () => { },
            clearSwapPreview: () => { }
        };
    }
    return context;
};
