/* Vercel Web Analytics queue. Calls are kept until consent.js loads the script after "Разрешить статистику". */
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
/* Marks that scripts run, so pages may hide elements that a script will animate in (with a CSS failsafe). */
document.documentElement.classList.add("js");
