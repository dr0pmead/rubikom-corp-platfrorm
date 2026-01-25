// Global polyfill for useInsertionEffect
// This ensures that useInsertionEffect is always available, even if React is imported incorrectly

if (typeof global !== 'undefined' && !global.__REACT_INSERTION_EFFECT_POLYFILLED__) {
    global.__REACT_INSERTION_EFFECT_POLYFILLED__ = true;

    // Patch React module to ensure useInsertionEffect is always available
    const Module = require('module');
    const originalRequire = Module.prototype.require;

    Module.prototype.require = function (id) {
        const module = originalRequire.apply(this, arguments);

        // If this is React and useInsertionEffect doesn't exist, add it
        if (id === 'react' && module && typeof module === 'object') {
            if (!module.useInsertionEffect && module.useLayoutEffect) {
                module.useInsertionEffect = module.useLayoutEffect;
                console.log('✓ useInsertionEffect polyfill applied to React');
            }
        }

        return module;
    };
}
