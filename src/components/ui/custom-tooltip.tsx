"use client";

import { useState, useRef, useEffect, ReactNode } from 'react';

interface CustomTooltipProps {
    content: string;
    children: ReactNode;
    placement?: 'top' | 'right' | 'bottom' | 'left';
    disabled?: boolean;
    delay?: number;
    showArrow?: boolean;
}

export function CustomTooltip({
    content,
    children,
    placement = 'right',
    disabled = false,
    delay = 300,
    showArrow = true
}: CustomTooltipProps) {
    const [isVisible, setIsVisible] = useState(false);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const triggerRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!isVisible || !triggerRef.current) return;

        const updatePosition = () => {
            if (!triggerRef.current) return;

            const childElement = triggerRef.current.firstElementChild as HTMLElement;
            const rect = childElement ? childElement.getBoundingClientRect() : triggerRef.current.getBoundingClientRect();
            const tooltipHeight = tooltipRef.current ? tooltipRef.current.offsetHeight : 0;

            const offset = showArrow ? 12 : 8;
            let x = 0;
            let y = 0;

            switch (placement) {
                case 'right':
                    x = rect.right + offset;
                    y = tooltipHeight > 0
                        ? rect.top + rect.height / 2 - tooltipHeight / 2
                        : rect.top + rect.height / 2;
                    break;
                case 'left':
                    x = rect.left - offset;
                    y = tooltipHeight > 0
                        ? rect.top + rect.height / 2 - tooltipHeight / 2
                        : rect.top + rect.height / 2;
                    break;
                case 'top':
                    x = rect.left + rect.width / 2;
                    y = rect.top - offset;
                    break;
                case 'bottom':
                    x = rect.left + rect.width / 2;
                    y = rect.bottom + offset;
                    break;
            }

            setPosition({ x, y });
        };

        updatePosition();
        const timer = setTimeout(updatePosition, 10);

        window.addEventListener('scroll', updatePosition, true);
        window.addEventListener('resize', updatePosition);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('scroll', updatePosition, true);
            window.removeEventListener('resize', updatePosition);
        };
    }, [isVisible, placement, showArrow]);

    const handleMouseEnter = () => {
        if (disabled) return;

        if (delay > 0) {
            timeoutRef.current = setTimeout(() => {
                setIsVisible(true);
            }, delay);
        } else {
            setIsVisible(true);
        }
    };

    const handleMouseLeave = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        setIsVisible(false);
    };

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    if (disabled) {
        return <>{children}</>;
    }

    const getArrowClasses = () => {
        const base = "absolute border-solid border-background";

        switch (placement) {
            case 'right':
                return `${base} left-[-4px] top-1/2 -translate-y-1/2 border-t-[4px] border-t-transparent border-r-[4px] border-b-[4px] border-b-transparent`;
            case 'left':
                return `${base} right-[-4px] top-1/2 -translate-y-1/2 border-t-[4px] border-t-transparent border-l-[4px] border-b-[4px] border-b-transparent`;
            case 'top':
                return `${base} bottom-[-4px] left-1/2 -translate-x-1/2 border-l-[4px] border-l-transparent border-t-[4px] border-r-[4px] border-r-transparent`;
            case 'bottom':
                return `${base} top-[-4px] left-1/2 -translate-x-1/2 border-l-[4px] border-l-transparent border-b-[4px] border-r-[4px] border-r-transparent`;
        }
    };

    const useTransform = placement !== 'right' || !tooltipRef.current;

    return (
        <>
            <div
                ref={triggerRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                style={{ display: 'contents' }}
            >
                {children}
            </div>

            
                {isVisible && (
                    <div
                        ref={tooltipRef}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                        className="fixed z-[9999] pointer-events-none"
                        style={{
                            left: position.x + 'px',
                            top: position.y + 'px',
                            transform: useTransform
                                ? (placement === 'right' ? 'translateY(-50%)' :
                                    placement === 'left' ? 'translate(-100%, -50%)' :
                                        placement === 'top' ? 'translate(-50%, -100%)' :
                                            'translate(-50%, 0)')
                                : 'none',
                        }}
                    >
                        <div className="relative px-2.5 py-1.5 rounded-[10px] text-[12px] font-medium whitespace-nowrap bg-background text-foreground shadow-[0_4px_14px_0_rgba(0,0,0,0.1)]">
                            {showArrow && <div className={getArrowClasses()} />}
                            {content}
                        </div>
                    </div>
                )}
            
        </>
    );
}
