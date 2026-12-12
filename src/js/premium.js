"use strict";
/* Performance layer: animations only run for sections that are on screen (CSS pauses the rest),
   and everything pauses while the tab is hidden or while the theme is switching. Honours Save-Data. */
(() => {
  const root = document.documentElement;
  if (navigator.connection && navigator.connection.saveData) root.classList.add("save-data");
  const targets = () => [...document.querySelectorAll("main > section, .footer")];
  if (!("IntersectionObserver" in window)) { targets().forEach(t => t.classList.add("deco-on")); return; }
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("deco-on", e.isIntersecting)), { rootMargin: "12% 0px" });
  targets().forEach(t => io.observe(t));
  addEventListener("pagehide", () => io.disconnect(), { once: true });
})();
