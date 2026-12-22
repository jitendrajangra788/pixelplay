"use client";

import { useEffect } from "react";

let lockCount = 0;
let savedScrollY = 0;
let savedStyles: Partial<CSSStyleDeclaration> = {};

function lock() {
  if (lockCount++ > 0) return;
  const body = document.body;
  const html = document.documentElement;
  savedScrollY = window.scrollY;
  const scrollbarWidth = window.innerWidth - html.clientWidth;
  savedStyles = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    overflow: body.style.overflow,
    paddingRight: body.style.paddingRight,
  };
  // position:fixed is the only reliable way to stop background scroll on iOS Safari.
  body.style.position = "fixed";
  body.style.top = `-${savedScrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  body.style.overflow = "hidden";
  if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
  html.classList.add("scroll-locked");
}

function unlock() {
  if (lockCount === 0 || --lockCount > 0) return;
  const body = document.body;
  Object.assign(body.style, savedStyles);
  window.scrollTo({ top: savedScrollY, behavior: "instant" });
  document.documentElement.classList.remove("scroll-locked");
}

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lock();
    return unlock;
  }, [active]);
}
