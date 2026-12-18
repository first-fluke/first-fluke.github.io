"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface AiSlideVisualProps {
  className: string;
  children: ReactNode;
}

/** A slide's picture with the overlay drawn on top of it (labels, leader
    lines, detection boxes, masks). The overlay stays hidden until the picture
    has loaded, so it is never drawn over an empty frame, and then fades in.
    An image that is already cached fires no `load` event after hydration, so
    the flag is read from the element itself on mount. */
export function AiSlideVisual({ className, children }: AiSlideVisualProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const image = frame.current?.querySelector("img");
    if (!image) return;
    if (image.complete && image.naturalWidth > 0) {
      setLoaded(true);
      return;
    }
    const show = () => setLoaded(true);
    image.addEventListener("load", show);
    return () => image.removeEventListener("load", show);
  }, []);

  return (
    <div ref={frame} className={className} data-loaded={loaded ? "true" : "false"}>
      {children}
    </div>
  );
}
