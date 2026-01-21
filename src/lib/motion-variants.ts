/**
 * Framer Motion Variants
 * Premium animation variants for layout and page transitions
 */

import { Variants } from "framer-motion";

// ============================================================================
// Container Variants
// ============================================================================

export const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.1,
        },
    },
};

export const fadeContainer: Variants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
        },
    },
};

// ============================================================================
// Item Variants
// ============================================================================

export const slideUp: Variants = {
    hidden: { y: 20, opacity: 0 },
    show: {
        y: 0,
        opacity: 1,
        transition: {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
        },
    },
};

export const slideDown: Variants = {
    hidden: { y: -20, opacity: 0 },
    show: {
        y: 0,
        opacity: 1,
        transition: {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
        },
    },
};

export const slideLeft: Variants = {
    hidden: { x: 20, opacity: 0 },
    show: {
        x: 0,
        opacity: 1,
        transition: {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
        },
    },
};

export const slideRight: Variants = {
    hidden: { x: -20, opacity: 0 },
    show: {
        x: 0,
        opacity: 1,
        transition: {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
        },
    },
};

export const scaleFade: Variants = {
    hidden: { scale: 0.95, opacity: 0 },
    show: {
        scale: 1,
        opacity: 1,
        transition: {
            duration: 0.3,
            ease: "easeOut",
        },
    },
};

export const scaleSpring: Variants = {
    hidden: { scale: 0.8, opacity: 0 },
    show: {
        scale: 1,
        opacity: 1,
        transition: {
            type: "spring",
            stiffness: 400,
            damping: 17,
        },
    },
};

// ============================================================================
// Modal/Dialog Variants
// ============================================================================

export const modalOverlay: Variants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            duration: 0.2,
        },
    },
    exit: {
        opacity: 0,
        transition: {
            duration: 0.2,
        },
    },
};

export const modalContent: Variants = {
    hidden: {
        opacity: 0,
        scale: 0.95,
        y: 20,
    },
    show: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
            duration: 0.3,
            ease: [0.22, 1, 0.36, 1],
        },
    },
    exit: {
        opacity: 0,
        scale: 0.95,
        y: 20,
        transition: {
            duration: 0.2,
        },
    },
};

// ============================================================================
// Dropdown/Menu Variants
// ============================================================================

export const dropdownMenu: Variants = {
    hidden: {
        opacity: 0,
        scale: 0.95,
        y: -10,
    },
    show: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
            duration: 0.15,
            ease: "easeOut",
        },
    },
    exit: {
        opacity: 0,
        scale: 0.95,
        y: -10,
        transition: {
            duration: 0.1,
        },
    },
};

export const dropdownItem: Variants = {
    hidden: { x: -10, opacity: 0 },
    show: {
        x: 0,
        opacity: 1,
    },
};

// ============================================================================
// Card Variants
// ============================================================================

export const cardHover = {
    y: -4,
    transition: {
        duration: 0.3,
        ease: [0.22, 1, 0.36, 1],
    },
};

export const cardTap = {
    scale: 0.98,
    transition: {
        duration: 0.1,
    },
};

// ============================================================================
// Button Variants
// ============================================================================

export const buttonHover = {
    scale: 1.02,
    transition: {
        type: "spring",
        stiffness: 400,
        damping: 17,
    },
};

export const buttonTap = {
    scale: 0.98,
    transition: {
        duration: 0.1,
    },
};

// ============================================================================
// Page Transition Variants
// ============================================================================

export const pageTransition: Variants = {
    hidden: {
        opacity: 0,
        x: -20,
    },
    show: {
        opacity: 1,
        x: 0,
        transition: {
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
        },
    },
    exit: {
        opacity: 0,
        x: 20,
        transition: {
            duration: 0.3,
        },
    },
};

// ============================================================================
// Utility Easing Functions
// ============================================================================

export const easing = {
    // Custom easing curves
    easeOutExpo: [0.19, 1, 0.22, 1],
    easeOutQuart: [0.25, 1, 0.5, 1],
    easeOutCubic: [0.33, 1, 0.68, 1],
    easeInOutCubic: [0.65, 0, 0.35, 1],

    // Spring presets
    springGentle: { type: "spring", stiffness: 300, damping: 20 },
    springMedium: { type: "spring", stiffness: 400, damping: 17 },
    springSnappy: { type: "spring", stiffness: 500, damping: 15 },
};
