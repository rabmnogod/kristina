/* Визитка: фильтр объектов, «Показать все», выбор объекта в заявку, страховка формы. form.js (общий для сети) — подключать после этого файла. */
(function () {
  var tabs = document.querySelectorAll(".vz-tabs button"), obs = [].slice.call(document.querySelectorAll(".vz-ob")), more = document.querySelector(".vz-more"), f = "", all = false;
  function draw() {
    var n = 0;
    obs.forEach(function (x) { var ok = !f || x.dataset.k === f; if (ok) n++; x.hidden = !ok || (!all && n > 6); });
    more.hidden = all || n <= 6; more.textContent = "Показать все: " + n;
  }
  if (more) {
    tabs.forEach(function (b) { b.onclick = function () { f = b.dataset.f; all = false; tabs.forEach(function (y) { y.setAttribute("aria-pressed", String(y === b)); }); draw(); }; });
    more.onclick = function () { all = true; draw(); }; draw();
  }
  var form = document.getElementById("zayavka"); if (!form) return;
  var msg = form.querySelector(".msg"), pick = form.querySelector(".pick");
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-vz-vybor]"); if (!a) return;
    form.elements.podbor.value = a.dataset.vzVybor; pick.querySelector("b").textContent = a.dataset.vzVybor; pick.hidden = !a.dataset.vzVybor;
  });
  /* Без ключа приёмника form.js ходил бы по кругу: сначала сами берём ключ, не дали — честно говорим и показываем телефоны. */
  var busy = false;
  document.addEventListener("submit", function (e) {
    if (e.target !== form || form.elements.k.value || !form.elements.soglasie.checked) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (busy) return; busy = true;
    var x = new XMLHttpRequest(); x.open("GET", "/api/klyuch"); x.timeout = 10000;
    x.onloadend = function () {
      busy = false; var k = ""; try { k = JSON.parse(x.responseText).k || ""; } catch (er) {}
      if (k) { form.elements.k.value = k; form.requestSubmit(); return; }
      msg.className = "msg bad"; msg.textContent = form.dataset.netSvyazi;
    };
    x.send();
  }, true);
})();
