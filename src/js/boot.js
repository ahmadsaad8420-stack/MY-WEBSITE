// Runs first (blocking, in <head>) so CSS can tell whether JavaScript is available.
document.documentElement.classList.add("js");
// Save-Data and reduced-motion visitors skip the full-screen intro so content (LCP) shows immediately.
try {
  const c = navigator.connection;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || (c && c.saveData)) {
    document.documentElement.classList.add("skip-intro");
  }
} catch {}
// Apply the saved theme before first paint, otherwise follow the visitor's system theme.
try {
  const t = localStorage.getItem("saad-theme");
  document.documentElement.dataset.theme = t === "light" || t === "dark"
    ? t
    : "dark"; // the immersive design is dark-first; a visitor's saved choice still wins
} catch {
  document.documentElement.dataset.theme = "dark";
}
// Safety net: if anything in script.js fails, never leave the full-screen loader covering the page.
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => { document.body.classList.remove("is-loading"); document.getElementById("siteLoader")?.classList.add("is-hidden"); }, 2500);
});
