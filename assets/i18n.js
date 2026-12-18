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

    // Trailer lightbox modal
    var modal = document.getElementById("trailer-modal");
    var modalVideo = document.getElementById("trailer-modal-video");
    var modalTitle = document.getElementById("trailer-modal-title");
    function closeModal() {
      if (!modal) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      if (modalVideo) {
        modalVideo.pause();
        modalVideo.removeAttribute("src");
        modalVideo.load();
      }
    }
    if (modal && modalVideo) {
      var triggers = document.querySelectorAll("[data-open-trailer]");
      for (var j = 0; j < triggers.length; j++) {
        triggers[j].addEventListener("click", function (e) {
          e.preventDefault();
          var src = this.getAttribute("data-open-trailer");
          var poster = this.getAttribute("data-trailer-poster") || "";
          var isCz = document.documentElement.classList.contains("lang-cz");
          var title = (isCz && this.getAttribute("data-trailer-title-cz")) || this.getAttribute("data-trailer-title") || "Official Trailer";
          if (modalTitle) modalTitle.textContent = title;
          if (poster) modalVideo.setAttribute("poster", poster);
          modalVideo.setAttribute("src", src);
          modalVideo.muted = false;
          modal.classList.add("is-open");
          modal.setAttribute("aria-hidden", "false");
          var p = modalVideo.play();
          if (p && p.catch) p.catch(function () {});
        });
      }
      var closers = modal.querySelectorAll("[data-close-trailer]");
      for (var k = 0; k < closers.length; k++) {
        closers[k].addEventListener("click", closeModal);
      }
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
      });
    }
  });
})();
