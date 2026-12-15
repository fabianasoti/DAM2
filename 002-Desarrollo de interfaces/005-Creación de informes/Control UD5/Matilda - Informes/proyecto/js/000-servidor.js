/*
 * Aviso si la página se abre sin servidor web.
 * Al abrir el archivo con doble clic (dirección file://) el navegador bloquea los módulos de
 * JavaScript y la página se queda en blanco sin decir por qué. Este archivo no es un módulo,
 * así que sí se ejecuta y lo explica.
 */
(function () {
  if (location.protocol !== "file:") return;
  var aviso = document.createElement("div");
  aviso.setAttribute("role", "alert");
  aviso.style.cssText = "position:fixed;inset:0;z-index:99;display:grid;place-content:center;gap:.75rem;padding:2rem;text-align:center;background:#F4F4EC;color:#363E2B;font:1.1rem/1.5 system-ui,sans-serif";
  aviso.innerHTML = "<h1 style=\"font:400 2.4rem Georgia,serif;margin:0\">Esta página necesita un servidor</h1>" +
    "<p style=\"max-width:36rem;margin:0 auto\">Si se abre con doble clic, el navegador bloquea parte del código y no se ve nada. " +
    "Abre una terminal en la carpeta <strong>proyecto</strong> y escribe:</p>" +
    "<pre style=\"background:#EBEDDC;border-radius:10px;padding:.75rem 1rem;margin:0 auto\">php -S localhost:8000</pre>" +
    "<p style=\"margin:0\">Después abre <strong>http://localhost:8000</strong> en el navegador.</p>";
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(aviso); });
})();
