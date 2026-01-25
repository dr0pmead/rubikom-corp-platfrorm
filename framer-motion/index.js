const React = require('react');

// Minimal shim for framer-motion to avoid useInsertionEffect errors
const motion = {
    div: (props) => {
        const { children, ...rest } = props;
        return React.createElement('div', rest, children);
    },
    span: (props) => {
        const { children, ...rest } = props;
        return React.createElement('span', rest, children);
    },
    button: (props) => {
        const { children, ...rest } = props;
        return React.createElement('button', rest, children);
    },
    a: (props) => {
        const { children, ...rest } = props;
        return React.createElement('a', rest, children);
    },
};

const AnimatePresence = ({ children }) => children || null;

// Export everything that framer-motion exports
module.exports = {
    motion,
    AnimatePresence,
    // Add other exports as needed
    useMotionValue: () => ({ get: () => 0, set: () => { } }),
    useSpring: () => ({ get: () => 0, set: () => { } }),
    useTransform: () => ({ get: () => 0, set: () => { } }),
    useAnimation: () => ({ start: () => { }, stop: () => { } }),
    useDragControls: () => ({ start: () => { } }),
};
