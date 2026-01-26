'use client';

import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useVelocity, useDragControls } from 'framer-motion';
import { FlowRenderer } from '../engine/renderer';
import { cn } from '@/lib/utils';
import { useDragContext } from '../context/DragContext';
import { useSwapContext } from '../context/SwapContext';
import { useReorderOnDrop } from '../hooks/useReorderOnDrop';

export const FlowCanvas = () => {
    const { isDragging, draggedNodeId, dragOrigin } = useDragContext();
    const { updateSwapPreview, clearSwapPreview } = useSwapContext();

    // Apply reorder when drag ends
    useReorderOnDrop();

    const containerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [constraints, setConstraints] = useState({ left: -2000, right: 2000, top: -2000, bottom: 2000 });
    const [zoom, setZoom] = useState(1);

    // 1. MAGIC FIX: Drag Controls
    // Позволяет начать перетаскивание с любого места, даже если "скатерть" уехала
    const dragControls = useDragControls();

    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const velocityX = useVelocity(x);
    const velocityY = useVelocity(y);

    const updateConstraints = () => {
        if (!containerRef.current || !contentRef.current) return;

        const viewport = containerRef.current.getBoundingClientRect();
        const nodes = contentRef.current.querySelectorAll('.flow-node-entity');

        if (nodes.length === 0) return;

        // Получаем текущее смещение камеры (чтобы вычесть его и получить "чистые" координаты)
        const currentX = x.get();
        const currentY = y.get();

        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        nodes.forEach(node => {
            const rect = node.getBoundingClientRect();

            // ВАЖНО: Переводим координаты из экранных (Screen) в локальные (Local Canvas)
            // Вычитаем viewport offset и текущий сдвиг камеры
            const localLeft = rect.left - viewport.left - currentX;
            const localTop = rect.top - viewport.top - currentY;

            minX = Math.min(minX, localLeft);
            minY = Math.min(minY, localTop);
            maxX = Math.max(maxX, localLeft + rect.width);
            maxY = Math.max(maxY, localTop + rect.height);
        });

        const contentWidth = maxX - minX;
        const contentHeight = maxY - minY;
        const margin = 300; // Отступ (насколько далеко можно увести схему)

        // ЛОГИКА ГРАНИЦ:
        // Мы хотим, чтобы контент мог уезжать, но не полностью.
        // left: насколько далеко можно утянуть ВЛЕВО (отрицательное число).
        // Это (Ширина контента - Ширина экрана) + Отступ.

        // Пример: Контент 2000px, Экран 1000px.
        // Можно утянуть влево на -(2000 - 1000 + 300) = -1300px.
        // Можно утянуть вправо на (0 + 300) = 300px (если считаем от левого края).

        // Но так как у нас `origin-center`, всё сложнее. Упростим:
        // Просто берем крайние точки контента и разрешаем им доходить до края экрана.

        setConstraints({
            // Левая граница: Правый край контента (maxX) может дойти до Левого края экрана + margin
            left: -(maxX - margin),

            // Правая граница: Левый край контента (minX) может дойти до Правого края экрана - margin
            right: (viewport.width - minX) - margin,

            // Верхняя граница: Нижний край контента (maxY) до Верха экрана
            top: -(maxY - margin),

            // Нижняя граница: Верхний край контента (minY) до Низа экрана
            bottom: (viewport.height - minY) - margin
        });
    };

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) {
            const delta = -e.deltaY * 0.001;
            setZoom(prev => Math.min(Math.max(prev + delta, 0.5), 2));
        }
    };

    useEffect(() => {
        updateConstraints();
        const interval = setInterval(updateConstraints, 1000);
        window.addEventListener('resize', updateConstraints);
        return () => {
            window.removeEventListener('resize', updateConstraints);
            clearInterval(interval);
        };
    }, []);

    // Swap preview: update on pointer move during canvas drag
    useEffect(() => {
        if (!isDragging || dragOrigin !== 'canvas' || !draggedNodeId) {
            // clearSwapPreview should be handled by useReorderOnDrop or when drag truly ends
            return;
        }

        const handlePointerMove = (e: PointerEvent) => {
            updateSwapPreview(draggedNodeId, e.clientY);
        };

        window.addEventListener('pointermove', handlePointerMove);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            clearSwapPreview();
        };
    }, [isDragging, dragOrigin, draggedNodeId, updateSwapPreview, clearSwapPreview]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full bg-[#f5f5f5] dark:bg-background relative overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
            onWheel={handleWheel}
            // 2. MAGIC FIX: Запускаем драг на КОНТЕЙНЕРЕ
            // Теперь неважно, где находится контент, мы хватаем "воздух" и тянем камеру
            onPointerDown={(e) => {
                // Игнорируем клики по самим нодам (пусть они обрабатывают свои события)
                if ((e.target as HTMLElement).closest('.flow-node-entity')) return;
                dragControls.start(e);
            }}
        >
            <motion.div
                ref={contentRef}
                className="absolute top-0 left-0 w-full h-full will-change-transform"

                // Передаем контроль хуку
                drag
                dragControls={dragControls}
                dragListener={false} // Отключаем встроенный лиснер, используем ручной onPointerDown выше

                dragConstraints={constraints}
                dragElastic={0.2}     // Резинка Apple-style
                dragMomentum={true}   // Инерция

                style={{ x, y, scale: zoom }}
            >
                {/* Сетка - делаем её бесконечной визуально */}
                <div
                    className="absolute inset-[-10000px] opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
                    style={{
                        backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
                        backgroundSize: '24px 24px'
                    }}
                />

                {/* Рендерер нод */}
                <div className="relative w-full h-full flex items-center justify-center">
                    {/* Центрируем стартовую точку, если нужно, или просто рендерим */}
                    <FlowRenderer nodeId="root" />
                </div>
            </motion.div>

            {/* Debug (можно удалить потом) */}
            <div className="absolute top-2 left-2 text-xs text-green-500 dark:text-green-400 font-mono pointer-events-none bg-black/50 px-2 py-1 rounded">
                Bounds: L{constraints.left.toFixed(0)} R{constraints.right.toFixed(0)} T{constraints.top.toFixed(0)} B{constraints.bottom.toFixed(0)}
            </div>
        </div>
    );
};
