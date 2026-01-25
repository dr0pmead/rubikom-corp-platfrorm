"use client";

import { useRef, useEffect } from 'react';
import gsap from 'gsap';

interface MagneticHoverProps {
    children: React.ReactNode;
    className?: string;
    isActive?: boolean;
    onClick?: () => void;
    title?: string;
}

export function MagneticHover({ children, className = '', isActive = false, onClick, title }: MagneticHoverProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const hoverBgRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        const hoverBg = hoverBgRef.current;
        if (!container || !hoverBg) return;

        const handleMouseMove = (e: MouseEvent) => {
            const rect = container.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            gsap.to(hoverBg, {
                x: x - hoverBg.offsetWidth / 2,
                y: y - hoverBg.offsetHeight / 2,
                duration: 0.3,
                ease: 'power2.out'
            });
        };

        const handleMouseEnter = () => {
            gsap.to(hoverBg, {
                opacity: 1,
                scale: 1,
                duration: 0.2,
                ease: 'power2.out'
            });
        };

        const handleMouseLeave = () => {
            gsap.to(hoverBg, {
                opacity: 0,
                scale: 0.8,
                duration: 0.2,
                ease: 'power2.out'
            });
        };

        container.addEventListener('mousemove', handleMouseMove);
        container.addEventListener('mouseenter', handleMouseEnter);
        container.addEventListener('mouseleave', handleMouseLeave);

        return () => {
            container.removeEventListener('mousemove', handleMouseMove);
            container.removeEventListener('mouseenter', handleMouseEnter);
            container.removeEventListener('mouseleave', handleMouseLeave);
        };
    }, []);

    return (
        <div
            ref={containerRef}
            className={`relative overflow-hidden cursor-pointer ${className}`}
            onClick={onClick}
            title={title}
        >
            {/* Magnetic hover background */}
            <div
                ref={hoverBgRef}
                className="absolute pointer-events-none rounded-[12px] transition-opacity"
                style={{
                    width: '100%',
                    height: '100%',
                    opacity: 0,
                    backgroundColor: isActive
                        ? 'var(--g-color-base-selection)'
                        : 'rgba(255, 255, 255, 0.05)',
                    filter: 'blur(8px)',
                }}
            />

            {/* Content */}
            <div className="relative z-10">
                {children}
            </div>
        </div>
    );
}
