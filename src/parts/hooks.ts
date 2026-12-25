// Small things that several parts of the page need.

import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** The width of an element, for a map that has to fit into it. Until a browser has measured it, `usual` is used. */
export const useWidth = <T extends HTMLElement>(usual: number): [RefObject<T | null>, number] => {
  const element = useRef<T>(null);
  const [width, setWidth] = useState(usual);
  useLayoutEffect(() => {
    const node = element.current;
    if (!node) return;
    const look = () => setWidth(node.clientWidth);
    look();
    const observer = new ResizeObserver(look);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [element, width];
};

/** Calls `then` once, as soon as so much of the element is on the screen. */
export const useSeen = <T extends HTMLElement>(then: () => void, share = 0.5): RefObject<T | null> => {
  const element = useRef<T>(null);
  const call = useRef(then);
  call.current = then;
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        call.current();
      },
      { threshold: share },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [share]);
  return element;
};

/** Whether things may move. */
export const mayMove = (): boolean => !matchMedia('(prefers-reduced-motion: reduce)').matches;
