(function () {
  var STORAGE_KEY = "azim_games_lang";

  function applyLang(lang) {
    var normalized = lang === "cz" ? "cz" : "en";
    if (normalized === "cz") {
      document.documentElement.classList.add("lang-cz");
      document.documentElement.setAttribute("lang", "cs");
    } else {
      document.documentElement.classList.remove("lang-cz");
      document.documentElement.setAttribute("lang", "en");
    }
    var btns = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < btns.length; i++) {
      var isAct = btns[i].getAttribute("data-set-lang") === normalized;
      btns[i].classList.toggle("is-active", isAct);
      btns[i].setAttribute("aria-pressed", isAct ? "true" : "false");
    }
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", function () {
    var saved = "en";
    try {
      var s = localStorage.getItem(STORAGE_KEY);
      if (s === "cz" || s === "en") saved = s;
    } catch (e) {}
    applyLang(saved);

    var btns = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        applyLang(this.getAttribute("data-set-lang"));
      });
    }

    var toggle = document.querySelector("[data-menu-toggle]");
    var nav = document.querySelector(".nav-links");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
  });
})();
