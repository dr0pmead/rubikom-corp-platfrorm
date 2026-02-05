"use client";

import { useEffect } from "react";
import gsap from "gsap";

const TOASTER_SELECTOR = "[data-sonner-toaster], .rplus-toaster";
const TOAST_SELECTOR = "[data-sonner-toast], .rplus-toast";
const MAX_INIT_ATTEMPTS = 12;

const animateIn = (element: HTMLElement) => {
  if (element.dataset.rplusAnimated === "true") return;
  element.dataset.rplusAnimated = "true";
  gsap.fromTo(
    element,
    { opacity: 0, y: 18, scale: 0.96 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.7,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    },
  );
};

const animateOut = (element: HTMLElement) => {
  gsap.to(element, {
    opacity: 0,
    y: 8,
    scale: 0.98,
    duration: 0.25,
    ease: "power2.in",
    overwrite: "auto",
  });
};

export function ToastMotion() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let attempts = 0;
    let observer: MutationObserver | null = null;

    const setup = (container: Element) => {
      const existing = container.querySelectorAll<HTMLElement>(TOAST_SELECTOR);
      existing.forEach((node) => animateIn(node));

      observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          mutation.addedNodes.forEach((node) => {
            if (!(node instanceof HTMLElement)) return;
            if (node.matches(TOAST_SELECTOR)) {
              animateIn(node);
              return;
            }
            node.querySelectorAll<HTMLElement>(TOAST_SELECTOR).forEach((child) => animateIn(child));
          });

          if (mutation.type === "attributes" && mutation.target instanceof HTMLElement) {
            if (mutation.target.matches(TOAST_SELECTOR)) {
              const state = mutation.target.getAttribute("data-state");
              if (state === "closed") animateOut(mutation.target);
            }
          }
        }
      });

      observer.observe(container, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-state"],
      });
    };

    const init = () => {
      const container = document.querySelector(TOASTER_SELECTOR);
      if (container) {
        setup(container);
        return;
      }

      attempts += 1;
      if (attempts < MAX_INIT_ATTEMPTS) {
        window.setTimeout(init, 200);
      }
    };

    init();

    return () => {
      observer?.disconnect();
      observer = null;
    };
  }, []);

  return null;
}
