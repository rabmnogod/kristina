/* Форма заявки и уведомление о cookie. Без библиотек. Заявка → POST /api/zayavka (Caddy → приёмник на нашем сервере в Москве). С 16.11 вместе с заявкой идёт источник перехода (скрытое поле istochnik). */
(function () {
  "use strict";
  var форма = document.getElementById("zayavka");
  var ymId = document.documentElement.getAttribute("data-ym");
  function цель(имя) { try { if (ymId && window.ym) { window.ym(Number(ymId), "reachGoal", имя); } } catch (e) {} }
  /* Источник перехода (16.11, замер): UTM-метки или откуда пришёл посетитель. Первый заход вкладки запоминается, чтобы переходы по страницам сайта его не затирали. */
  function чисто(с, п) { return String(с || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").replace(/^ | $/g, "").slice(0, п || 60); }
  function источник() {
    var сохр = "";
    try { сохр = window.sessionStorage.getItem("ist") || ""; } catch (e) {}
    var q = {};
    try { String(location.search || "").replace(/^\?/, "").split("&").forEach(function (п) { var ч = п.split("="); if (ч[0]) { q[ч[0].toLowerCase()] = decodeURIComponent((ч[1] || "").replace(/\+/g, " ")); } }); } catch (e) {}
    var знач = "";
    if (q.utm_source || q.utm_medium || q.utm_campaign) {
      знач = "метки " + [q.utm_source, q.utm_medium, q.utm_campaign, q.utm_term, q.utm_content].map(function (в) { return чисто(в, 30); }).filter(Boolean).join(" / ");
    } else if (q.yclid) {
      знач = "реклама Яндекса (yclid)";
    } else if (q.gclid) {
      знач = "реклама Google (gclid)";
    } else {
      var хост = "";
      try { хост = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) {}
      if (хост && хост !== location.hostname.toLowerCase().replace(/^www\./, "")) {
        if (/^(yandex\.(ru|com|by|kz|uz|com\.tr)|ya\.ru)$/.test(хост)) { знач = "поиск Яндекса"; }
        else if (/^google\.[a-z.]+$/.test(хост)) { знач = "поиск Google"; }
        else if (/^bing\.com$/.test(хост)) { знач = "поиск Bing"; }
        else if (/^duckduckgo\.com$/.test(хост)) { знач = "поиск DuckDuckGo"; }
        else if (/^(go|search)\.mail\.ru$/.test(хост)) { знач = "поиск Mail.ru"; }
        else { знач = "ссылка с " + чисто(хост, 60); }
      }
    }
    if (!знач) { знач = сохр || "прямой заход"; }
    знач = чисто(знач, 110);
    try { window.sessionStorage.setItem("ist", знач); } catch (e) {}
    return знач;
  }
  function ключ(готово) {
    var x = new XMLHttpRequest();
    x.open("GET", "/api/klyuch");
    x.onload = function () { try { var о = JSON.parse(x.responseText); if (о.k) { форма.elements.k.value = о.k; форма.setAttribute("data-t", String(Date.now())); } } catch (e) {} if (готово) { готово(); } };
    x.onerror = function () { if (готово) { готово(); } };
    x.send();
  }
  источник();
  var калькулятор = document.getElementById("ipoteka-calc");
  if (калькулятор && форма) {
    var состояние = калькулятор.querySelector("[data-calc-status]");
    var загрузка = false;
    function открытьКалькулятор() {
      if (!калькулятор.open || загрузка) { return; }
      загрузка = true;
      состояние.textContent = "Загружаем калькулятор…";
      import(калькулятор.dataset.script).then(function (модуль) {
        модуль.init(калькулятор, форма);
        состояние.textContent = "";
        калькулятор.removeEventListener("toggle", открытьКалькулятор);
      }).catch(function () {
        загрузка = false;
        состояние.textContent = "Калькулятор не загрузился. Закройте и откройте его, чтобы повторить.";
      });
    }
    калькулятор.addEventListener("toggle", открытьКалькулятор);
    открытьКалькулятор();
  }
  if (форма) {
    var сообщение = форма.querySelector(".msg");
    var кнопка = форма.querySelector("button[type=submit]");
    ключ();
    форма.addEventListener("submit", function (е) {
      е.preventDefault();
      сообщение.className = "msg"; сообщение.textContent = "";
      if (!форма.elements.soglasie.checked) { сообщение.className = "msg bad"; сообщение.textContent = "Поставьте отметку согласия на обработку данных."; return; }
      if (!форма.elements.k.value) { ключ(function () { форма.requestSubmit ? форма.requestSubmit() : форма.dispatchEvent(new Event("submit", { cancelable: true })); }); return; }
      var пол = форма.elements.istochnik;
      if (!пол) { пол = document.createElement("input"); пол.type = "hidden"; пол.name = "istochnik"; форма.appendChild(пол); }
      пол.value = источник();
      var пары = [];
      Array.prototype.forEach.call(форма.elements, function (э) {
        if (!э.name || э.type === "submit") { return; }
        if (э.type === "checkbox") { if (э.checked) { пары.push(encodeURIComponent(э.name) + "=da"); } return; }
        пары.push(encodeURIComponent(э.name) + "=" + encodeURIComponent(э.value));
      });
      кнопка.disabled = true;
      var x = new XMLHttpRequest();
      x.open("POST", "/api/zayavka");
      x.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
      x.setRequestHeader("X-Requested-With", "XMLHttpRequest");
      x.setRequestHeader("Accept", "application/json");
      var изКалькулятора = форма.dataset.calcLead === "yes";
      x.onload = function () {
        кнопка.disabled = false;
        var о = {};
        try { о = JSON.parse(x.responseText); } catch (e) {}
        сообщение.textContent = о.сообщение || "Не получилось отправить. Позвоните нам, пожалуйста.";
        if (о.ок) {
          сообщение.className = "msg ok"; цель("zayavka");
          if (изКалькулятора) { цель("calc_lead"); }
          delete форма.dataset.calcLead;
          форма.reset(); форма.elements.k.value = ""; ключ();
        } else {
          сообщение.className = "msg bad"; if (о.обновить) { ключ(); }
        }
      };
      x.onerror = function () { кнопка.disabled = false; сообщение.className = "msg bad"; сообщение.textContent = "Нет связи. Позвоните нам, пожалуйста."; };
      x.send(пары.join("&"));
    });
  }
  var к = document.getElementById("cookie");
  if (к) {
    var скрыто = false;
    try { скрыто = localStorage.getItem("cookie-ok") === "1"; } catch (e) {}
    if (!скрыто) { к.style.display = "block"; }
    var б = к.querySelector("button");
    if (б) { б.addEventListener("click", function () { к.style.display = "none"; try { localStorage.setItem("cookie-ok", "1"); } catch (e) {} }); }
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-goal]"), function (э) {
    э.addEventListener("click", function () { цель(э.getAttribute("data-goal")); });
  });
})();
