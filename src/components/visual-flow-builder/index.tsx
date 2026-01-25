'use client';

import React from 'react';
import {
    DndContext,
    DragOverlay,
    useSensor,
    useSensors,
    MouseSensor,
    TouchSensor,
    pointerWithin
} from '@dnd-kit/core';
import { CollapsibleSidebar } from './components/CollapsibleSidebar';
import { FlowCanvas } from './components/FlowCanvas';
import { Card, Text, Icon } from '@gravity-ui/uikit';
import { useFlowStore } from './store';
import { ProcessNode } from './components/ProcessNode';
import { DragPhysics } from './components/DragPhysics';

export const VisualFlowBuilder = () => {
    const insertNodeAfter = useFlowStore(s => s.insertNodeAfter);
    const moveNode = useFlowStore(s => s.moveNode);
    const [activeDragItem, setActiveDragItem] = React.useState<any>(null);
    const [pointerPosition, setPointerPosition] = React.useState<{ x: number; y: number } | null>(null);

    // Track pointer movement globally when dragging
    React.useEffect(() => {
        if (!activeDragItem) {
            setPointerPosition(null);
            return;
        }

        const handlePointerMove = (e: PointerEvent) => {
            setPointerPosition({ x: e.clientX, y: e.clientY });
        };

        window.addEventListener('pointermove', handlePointerMove);
        return () => window.removeEventListener('pointermove', handlePointerMove);
    }, [activeDragItem]);

    // Activation constraints to avoid accidental drags
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: { distance: 10 },
        }),
        useSensor(TouchSensor, {
            activationConstraint: { delay: 100, tolerance: 5 },
        })
    );

    const handleDragStart = (event: any) => {
        console.log('🎯 DragStart', event.active.data.current);
        setActiveDragItem(event.active.data.current);
    };

    const handleDragEnd = (event: any) => {
        const { active, over } = event;
        console.log('🎯 DragEnd');
        setActiveDragItem(null);
        setPointerPosition(null);

        console.log('DragEnd Info:', { active, over });

        if (!over) {
            console.log('Dropped in void - NO OVER DETECTED');
            return;
        }

        // Extract Data
        const origin = active.data.current?.origin;
        const targetData = over.data.current;
        console.log('Drop Logic:', { origin, targetData });

        // 1. Sidebar -> InsertZone
        if (origin === 'sidebar' && targetData?.afterNodeId) {
            const afterNodeId = targetData.afterNodeId;
            const type = active.data.current.type;
            const title = active.data.current.title;

            console.log('Creating NEW node after:', afterNodeId);

            // Use simple ID generation for client-side demo
            const id = `node-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

            insertNodeAfter(afterNodeId, {
                id,
                type,
                data: {
                    title,
                    description: 'New Item',
                    icon: active.data.current.icon
                }
            });
        }
        // 2. Canvas Node -> InsertZone (Move/Reorder)
        else if (origin === 'canvas' && targetData?.afterNodeId) {
            console.log('Moving EXISTING node:', active.id, 'after', targetData.afterNodeId);

            if (active.id !== targetData.afterNodeId) {
                moveNode(active.id, targetData.afterNodeId);
            } else {
                console.log('Skipped move (target is self)');
            }
        } else {
            console.log('Unnamed drop condition reached');
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="w-full h-screen bg-[#f5f5f5] dark:bg-background text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative">

                {/* Main Canvas Area */}
                <div className="absolute inset-0 z-0">
                    <FlowCanvas />
                </div>

                {/* Right Floating Collapsible Sidebar */}
                <div className="absolute right-6 top-6 bottom-6 z-20 flex flex-col pointer-events-none">
                    <CollapsibleSidebar />
                </div>

                {/* Drag Overlay - Beautiful ghost preview with physics */}
                <DragOverlay dropAnimation={null}>
                    {activeDragItem && activeDragItem.title ? (
                        <DragPhysics isActive={!!activeDragItem}>
                            <div style={{ opacity: 0.9 }}>
                                <Card
                                    className="w-[280px] p-3 bg-surface rounded-[12px] flex items-center gap-3"
                                    view="flat"
                                    style={{
                                        boxShadow: '0 8px 32px 0 rgb(0 0 0 / 0.16)',
                                        transform: 'rotate(-2deg)',
                                        cursor: 'grabbing',
                                        transition: 'transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1)'
                                    }}
                                >
                                    {/* Drag handle dots */}
                                    <div className="flex-shrink-0 text-foreground/40">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                            <circle cx="5" cy="4" r="1.5" />
                                            <circle cx="11" cy="4" r="1.5" />
                                            <circle cx="5" cy="8" r="1.5" />
                                            <circle cx="11" cy="8" r="1.5" />
                                            <circle cx="5" cy="12" r="1.5" />
                                            <circle cx="11" cy="12" r="1.5" />
                                        </svg>
                                    </div>

                                    {/* Icon */}
                                    <div className="w-7 h-7 rounded-[8px] bg-surface-muted flex items-center justify-center">
                                        {activeDragItem.icon && <Icon data={activeDragItem.icon} size={16} className="text-foreground/70" />}
                                    </div>

                                    {/* Title */}
                                    <Text className="text-foreground font-semibold text-[13px] flex-1">{activeDragItem.title}</Text>
                                </Card>
                            </div>
                        </DragPhysics>
                    ) : null}
                </DragOverlay>
            </div>
        </DndContext>
    );
};
