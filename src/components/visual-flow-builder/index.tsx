'use client';

import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
    DndContext,
    PointerSensor,
    useSensor,
    useSensors,
    TouchSensor,
    pointerWithin,
} from '@dnd-kit/core';
import { CollapsibleSidebar } from './components/CollapsibleSidebar';
import { FlowCanvas } from './components/FlowCanvas';
import { useFlowStore } from './store';
import { NodeCard } from './components/NodeCard';
import { PhysicsOverlayWrapper } from './components/PhysicsOverlayWrapper';
import { DragContextProvider } from './context/DragContext';
import { SwapProvider } from './context/SwapContext';

export const VisualFlowBuilder = () => {
    const insertNodeAfter = useFlowStore(s => s.insertNodeAfter);

    // Стейты
    const [activeDragItem, setActiveDragItem] = React.useState<any>(null);
    const [pointerPosition, setPointerPosition] = React.useState<{ x: number; y: number } | null>(null);
    const [isDropping, setIsDropping] = React.useState(false);
    // Позиция для возврата (сохраняем при dragStart)
    const [returnPosition, setReturnPosition] = React.useState<{ x: number; y: number } | null>(null);
    // Флаг что летим домой (void drop)
    const [isReturning, setIsReturning] = React.useState(false);
    // ID ноды для динамического отслеживания позиции при return
    const [returnNodeId, setReturnNodeId] = React.useState<string | null>(null);
    // Смещение курсора от левого-верхнего угла ноды
    const [dragOffset, setDragOffset] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });

    // Следим за курсором для физики (НО НЕ когда возвращаемся!)
    React.useEffect(() => {
        if (!activeDragItem || isReturning) {
            // Не сбрасываем position при return - нужна для расчета финальной позиции
            if (!activeDragItem) {
                setPointerPosition(null);
            }
            return;
        }
        const handlePointerMove = (e: PointerEvent) => {
            setPointerPosition({ x: e.clientX, y: e.clientY });
        };
        window.addEventListener('pointermove', handlePointerMove);
        return () => window.removeEventListener('pointermove', handlePointerMove);
    }, [activeDragItem, isReturning]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } })
    );


    const handleDragStart = (event: any) => {
        console.log('🚀 DragStart:', event.active.data.current);
        setIsDropping(false);
        setIsReturning(false);
        setActiveDragItem(event.active.data.current);

        // КАСТОМНАЯ АНИМАЦИЯ ВОЗВРАТА: Сохраняем позицию ноды и offset курсора
        const origin = event.active.data.current?.origin;
        if (origin === 'canvas') {
            // Сохраняем ID ноды для динамического отслеживания при camera movement
            setReturnNodeId(event.active.id);

            const nodeElement = document.querySelector(`[data-node-id="${event.active.id}"]`);
            if (nodeElement) {
                const rect = nodeElement.getBoundingClientRect();
                setReturnPosition({ x: rect.left, y: rect.top });

                // Вычисляем offset курсора от левого-верхнего угла ноды
                const pointerX = event.activatorEvent?.clientX ?? rect.left + rect.width / 2;
                const pointerY = event.activatorEvent?.clientY ?? rect.top + rect.height / 2;
                const offsetX = pointerX - rect.left;
                const offsetY = pointerY - rect.top;
                setDragOffset({ x: offsetX, y: offsetY });

                console.log('📍 Saved return position:', { x: rect.left, y: rect.top }, 'offset:', { offsetX, offsetY });
            }
        } else {
            setReturnNodeId(null);
            setDragOffset({ x: 160, y: 30 }); // Для sidebar - просто центрируем
        }
    };

    const handleDragEnd = (event: any) => {
        const { active, over } = event;
        const origin = active.data.current?.origin;

        console.log('🎯 DragEnd:', { origin, hasOver: !!over, activeId: active.id, overId: over?.id });

        // --- СЦЕНАРИЙ 1: Бросили в пустоту ---
        if (!over) {
            console.log('Void drop, origin:', origin);
            // Если это был канвас - летим назад плавно (КАСТОМНАЯ АНИМАЦИЯ)
            if (origin === 'canvas') {
                setIsReturning(true); // Включаем анимацию возврата
                setTimeout(() => {
                    setActiveDragItem(null);
                    setPointerPosition(null);
                    setIsReturning(false);
                    setReturnPosition(null);
                    setReturnNodeId(null);
                }, 500); // Длительность анимации возврата
            } else {
                // Если из меню в пустоту - просто исчезаем
                setActiveDragItem(null);
                setPointerPosition(null);
            }
            return;
        }

        // --- СЦЕНАРИЙ 2: Дроп из МЕНЮ (Sidebar) ---
        if (origin === 'sidebar') {
            console.log('Sidebar drop');
            const newNodeType = active.data.current?.type;

            // InsertZone имеет ID "insert-zone-{nodeId}", нужно извлечь nodeId
            const overId = String(over.id);
            const afterNodeId = overId.startsWith('insert-zone-')
                ? overId.replace('insert-zone-', '')
                : overId;

            if (newNodeType && afterNodeId) {
                const newNode = {
                    id: crypto.randomUUID(),
                    type: newNodeType,
                    data: {
                        title: active.data.current?.title || 'New Node',
                        description: 'Configure this action',
                        isNew: true, // Включаем анимацию появления в ProcessNode
                        icon: active.data.current?.icon
                    }
                };
                insertNodeAfter(afterNodeId, newNode);

                // МГНОВЕННО убираем оверлей. Нода уже там.
                setActiveDragItem(null);
                setPointerPosition(null);
            }
            return;
        }

        // --- СЦЕНАРИЙ 3: Дроп канвас ноды ---
        // Swap логика обрабатывается через useReorderOnDrop hook
        if (origin === 'canvas') {
            console.log('Canvas drag ended - swap handled by useReorderOnDrop');
            setIsDropping(true);

            setTimeout(() => {
                setActiveDragItem(null);
                setPointerPosition(null);
                setIsDropping(false);
            }, 350);
        }
    };

    // Контекст для передачи состояния drag во все дочерние компоненты
    const dragContextValue = useMemo(() => ({
        isDragging: !!activeDragItem,
        draggedNodeId: activeDragItem?.nodeData?.id || null,
        dragOrigin: activeDragItem?.origin || null
    }), [activeDragItem]);

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <DragContextProvider value={dragContextValue}>
                <SwapProvider>
                    <div className="w-full h-screen bg-[#f5f5f5] dark:bg-background text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative">
                        <div className="absolute inset-0 z-0">
                            <FlowCanvas />
                        </div>

                        <div className="absolute right-6 top-6 bottom-6 z-20 flex flex-col pointer-events-none">
                            <CollapsibleSidebar />
                        </div>

                        {/* КАСТОМНЫЙ OVERLAY - полностью под нашим контролем */}
                        {/* Показываем пока есть activeDragItem (во время drag И во время return animation) */}
                        {activeDragItem && (
                            <div
                                className="fixed z-50 pointer-events-none"
                                style={{
                                    // Позиционируем так, чтобы нода была точно там где она визуально находится
                                    // Курсор - offset = левый верхний угол ноды
                                    left: (pointerPosition?.x ?? 0) - dragOffset.x,
                                    top: (pointerPosition?.y ?? 0) - dragOffset.y,
                                }}
                            >
                                <PhysicsOverlayWrapper
                                    isDropping={isDropping}
                                    pointerX={pointerPosition?.x || 0}
                                    isReturning={isReturning}
                                    returnPosition={returnPosition}
                                    returnNodeId={returnNodeId}
                                >
                                    <NodeCard
                                        node={activeDragItem.nodeData || {
                                            id: 'temp',
                                            type: activeDragItem.type || 'action',
                                            data: {
                                                title: activeDragItem.title,
                                                icon: activeDragItem.icon,
                                                description: activeDragItem.description
                                            }
                                        }}
                                        canDrag={true}
                                        isOverlay={true}
                                    />
                                </PhysicsOverlayWrapper>
                            </div>
                        )}
                    </div>
                </SwapProvider>
            </DragContextProvider>
        </DndContext >
    );
};
