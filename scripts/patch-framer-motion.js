const fs = require('fs');
const path = require('path');

// Paths to the installed framer-motion package entry points
const cjsEntryPath = path.join(__dirname, '..', 'node_modules', 'framer-motion', 'dist', 'cjs', 'index.js');
const esEntryPath = path.join(__dirname, '..', 'node_modules', 'framer-motion', 'dist', 'es', 'index.mjs');

// CommonJS shim
const cjsShimContent = `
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
  useMotionValue: () => ({ get: () => 0, set: () => {} }),
  useSpring: () => ({ get: () => 0, set: () => {} }),
  useTransform: () => ({ get: () => 0, set: () => {} }),
  useAnimation: () => ({ start: () => {}, stop: () => {} }),
  useDragControls: () => ({ start: () => {} }),
};
`;

// ES Module shim
const esShimContent = `
import React from 'react';

// Minimal shim for framer-motion to avoid useInsertionEffect errors
export const motion = {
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

export const AnimatePresence = ({ children }) => children || null;

// Export other common functions
export const useMotionValue = () => ({ get: () => 0, set: () => {} });
export const useSpring = () => ({ get: () => 0, set: () => {} });
export const useTransform = () => ({ get: () => 0, set: () => {} });
export const useAnimation = () => ({ start: () => {}, stop: () => {} });
export const useDragControls = () => ({ start: () => {} });
`;

try {
  let patched = false;

  // Patch CommonJS entry point
  if (fs.existsSync(cjsEntryPath)) {
    console.log('Patching framer-motion CJS entry point...');
    fs.writeFileSync(cjsEntryPath, cjsShimContent, 'utf8');
    console.log('✓ CJS entry patched');
    patched = true;
  }

  // Patch ES Module entry point
  if (fs.existsSync(esEntryPath)) {
    console.log('Patching framer-motion ES module entry point...');
    fs.writeFileSync(esEntryPath, esShimContent, 'utf8');
    console.log('✓ ES module entry patched');
    patched = true;
  }

  if (patched) {
    console.log('✓ framer-motion patched successfully to avoid useInsertionEffect errors');
  } else {
    console.log('⚠ framer-motion not found, skipping patch');
  }
} catch (error) {
  console.error('Error patching framer-motion:', error.message);
  // Don't fail the install if patching fails
}
