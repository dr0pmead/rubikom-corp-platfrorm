import gsap from "gsap";

/**
 * Premium GSAP Animation Presets
 * Commercial-quality micro-interactions and transitions
 */

// ============================================================================
// Button Animations
// ============================================================================

export const buttonHover = {
    scale: 1.02,
    duration: 0.2,
    ease: "power2.out",
};

export const buttonPress = {
    scale: 0.98,
    duration: 0.1,
    ease: "power2.in",
};

export const buttonGlow = {
    boxShadow: [
        "0 0 0 0 rgba(227, 30, 36, 0.4)",
        "0 0 0 8px rgba(227, 30, 36, 0)",
    ],
    duration: 1.5,
    repeat: -1,
    ease: "power1.inOut",
};

// ============================================================================
// Card Animations
// ============================================================================

export const cardHover = {
    y: -4,
    boxShadow: "0 12px 24px rgba(0, 0, 0, 0.4)",
    borderColor: "rgba(227, 30, 36, 0.3)",
    duration: 0.3,
    ease: "power3.out",
};

export const cardReset = {
    y: 0,
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.3)",
    borderColor: "rgba(255, 255, 255, 0.05)",
    duration: 0.3,
    ease: "power3.out",
};

// ============================================================================
// Input Animations
// ============================================================================

export const inputFocus = {
    borderColor: "#E31E24",
    boxShadow: "0 0 0 3px rgba(227, 30, 36, 0.2)",
    duration: 0.2,
    ease: "power2.out",
};

export const inputBlur = {
    borderColor: "rgba(255, 255, 255, 0.05)",
    boxShadow: "0 0 0 0 rgba(227, 30, 36, 0)",
    duration: 0.2,
    ease: "power2.out",
};

// ============================================================================
// Loading Animations
// ============================================================================

export const spinnerRotate = {
    rotation: 360,
    duration: 1,
    repeat: -1,
    ease: "linear",
};

export const pulseScale = {
    scale: [1, 1.1, 1],
    duration: 1.5,
    repeat: -1,
    ease: "power1.inOut",
};

// ============================================================================
// Entrance Animations
// ============================================================================

export const fadeInUp = (element: HTMLElement, delay = 0) => {
    return gsap.fromTo(
        element,
        {
            opacity: 0,
            y: 20,
        },
        {
            opacity: 1,
            y: 0,
            duration: 0.6,
            delay,
            ease: "power3.out",
        }
    );
};

export const fadeInScale = (element: HTMLElement, delay = 0) => {
    return gsap.fromTo(
        element,
        {
            opacity: 0,
            scale: 0.9,
        },
        {
            opacity: 1,
            scale: 1,
            duration: 0.4,
            delay,
            ease: "back.out(1.7)",
        }
    );
};

export const slideInRight = (element: HTMLElement, delay = 0) => {
    return gsap.fromTo(
        element,
        {
            opacity: 0,
            x: 50,
        },
        {
            opacity: 1,
            x: 0,
            duration: 0.5,
            delay,
            ease: "power3.out",
        }
    );
};

// ============================================================================
// Stagger Animations
// ============================================================================

export const staggerFadeIn = (elements: HTMLElement[], stagger = 0.1) => {
    return gsap.fromTo(
        elements,
        {
            opacity: 0,
            y: 20,
        },
        {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger,
            ease: "power3.out",
        }
    );
};

// ============================================================================
// Utility Functions
// ============================================================================

export const animateOnMount = (element: HTMLElement, animation: string = "fadeInUp") => {
    switch (animation) {
        case "fadeInUp":
            return fadeInUp(element);
        case "fadeInScale":
            return fadeInScale(element);
        case "slideInRight":
            return slideInRight(element);
        default:
            return fadeInUp(element);
    }
};

export const hoverEffect = (element: HTMLElement, config = cardHover) => {
    gsap.to(element, config);
};

export const resetHoverEffect = (element: HTMLElement, config = cardReset) => {
    gsap.to(element, config);
};
