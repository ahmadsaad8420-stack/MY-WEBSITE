document.documentElement.classList.add("js");try{const c=navigator.connection;if(matchMedia("(prefers-reduced-motion: reduce)").matches||(c&&c.saveData)){document.documentElement.classList.add("skip-intro");}}catch{}
try{const t=localStorage.getItem("saad-theme");document.documentElement.dataset.theme=t==="light"||t==="dark"
?t
:"dark";}catch{document.documentElement.dataset.theme="dark";}
document.addEventListener("DOMContentLoaded",()=>{setTimeout(()=>{document.body.classList.remove("is-loading");document.getElementById("siteLoader")?.classList.add("is-hidden");},2500);});