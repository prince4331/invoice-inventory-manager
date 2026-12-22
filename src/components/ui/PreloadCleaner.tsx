"use client";

import { useEffect } from "react";

export default function PreloadCleaner() {
  useEffect(() => {
    const onLoad = () => {
      try {
        // Remove preloaded CSS link tags without `as` attribute
        const cssLinks = Array.from(document.querySelectorAll('link[rel="preload"][href$=".css"]')) as HTMLLinkElement[];
        cssLinks.forEach((link) => {
          const href = link.getAttribute("href") || "";
          const hasAs = link.hasAttribute("as");
          if (!hasAs || href.includes("root-of-the-server")) {
            link.parentElement?.removeChild(link);
          }
        });

        // Remove preloaded font files that aren't being used
        const fontLinks = Array.from(document.querySelectorAll('link[rel="preload"][href*=".woff2"]')) as HTMLLinkElement[];
        fontLinks.forEach((link) => {
          link.parentElement?.removeChild(link);
        });
      } catch {
        // swallow errors — this is a best-effort cleanup
      }
    };

    // Small delay to let fonts load naturally first
    const timer = setTimeout(onLoad, 3000);

    if (document.readyState !== "complete") {
      // Store reference so we can properly remove it in cleanup
      const delayedOnLoad = () => setTimeout(onLoad, 3000);
      window.addEventListener("load", delayedOnLoad);

      return () => {
        clearTimeout(timer);
        window.removeEventListener("load", delayedOnLoad);
      };
    }

    return () => {
      clearTimeout(timer);
    };
  }, []);

  return null;
}
