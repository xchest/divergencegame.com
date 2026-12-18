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

  function pauseOtherVideos(exceptVid) {
    var all = document.querySelectorAll("video");
    for (var i = 0; i < all.length; i++) {
      if (all[i] !== exceptVid && !all[i].paused) {
        all[i].pause();
      }
    }
  }

  function setVideoSource(vid, src, poster) {
    if (!vid || !src) return;
    if (poster) vid.setAttribute("poster", poster);
    // Remove child <source> tags so vid.src is the single authoritative source across Chrome & Safari
    var sources = vid.querySelectorAll("source");
    for (var i = 0; i < sources.length; i++) {
      sources[i].parentNode.removeChild(sources[i]);
    }
    vid.setAttribute("src", src);
    vid.src = src;
    vid.load();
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

    // Never allow two videos on the same page to play audio simultaneously
    var allVids = document.querySelectorAll("video");
    for (var v = 0; v < allVids.length; v++) {
      allVids[v].addEventListener("play", function () {
        pauseOtherVideos(this);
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
          pauseOtherVideos(modalVideo);
          var src = this.getAttribute("data-open-trailer");
          var poster = this.getAttribute("data-trailer-poster") || "";
          var isCz = document.documentElement.classList.contains("lang-cz");
          var title = (isCz && this.getAttribute("data-trailer-title-cz")) || this.getAttribute("data-trailer-title") || "Official Trailer";
          if (modalTitle) modalTitle.textContent = title;
          setVideoSource(modalVideo, src, poster);
          modalVideo.muted = false;
          modal.classList.add("is-open");
          modal.setAttribute("aria-hidden", "false");
          var p = modalVideo.play();
          if (p && p.catch) {
            p.catch(function () {
              // If strict browser blocks unmuted autoplay, keep controls ready for immediate tap
            });
          }
        });
      }
      var closers = modal.querySelectorAll("[data-close-trailer]");
      for (var k = 0; k < closers.length; k++) {
        closers[k].addEventListener("click", closeModal);
      }
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal();
      });
    }

    // Dual-trailer switcher (Cinematic vs Gameplay) — reliable across Chrome, Edge & iOS Safari
    var switchers = document.querySelectorAll("[data-trailer-switch]");
    for (var s = 0; s < switchers.length; s++) {
      switchers[s].addEventListener("click", function () {
        var group = this.closest("[data-trailer-group]");
        if (!group) return;
        var vid = group.querySelector("video");
        if (this.classList.contains("is-active")) {
          if (vid && vid.paused) {
            pauseOtherVideos(vid);
            var pa = vid.play();
            if (pa && pa.catch) pa.catch(function () {});
          }
          return;
        }
        var gbtns = group.querySelectorAll("[data-trailer-switch]");
        for (var b = 0; b < gbtns.length; b++) {
          var on = gbtns[b] === this;
          gbtns[b].classList.toggle("is-active", on);
          gbtns[b].setAttribute("aria-pressed", on ? "true" : "false");
        }
        if (vid) {
          var src = this.getAttribute("data-src");
          var poster = this.getAttribute("data-poster");
          setVideoSource(vid, src, poster);
          pauseOtherVideos(vid);
          var pr = vid.play();
          if (pr && pr.catch) pr.catch(function () {});
        }
      });
    }

    // Screenshot zoom lightbox
    var imgModal = document.getElementById("img-modal");
    var imgModalEl = document.getElementById("img-modal-pic");
    var imgModalCap = document.getElementById("img-modal-cap");
    function closeImgModal() {
      if (!imgModal) return;
      imgModal.classList.remove("is-open");
      imgModal.setAttribute("aria-hidden", "true");
    }
    if (imgModal && imgModalEl) {
      var zoomCards = document.querySelectorAll("[data-zoom-img]");
      for (var z = 0; z < zoomCards.length; z++) {
        zoomCards[z].addEventListener("click", function () {
          var src = this.getAttribute("data-zoom-img");
          var isCz = document.documentElement.classList.contains("lang-cz");
          var cap = (isCz && this.getAttribute("data-zoom-cap-cz")) || this.getAttribute("data-zoom-cap") || "";
          imgModalEl.setAttribute("src", src);
          imgModalEl.setAttribute("alt", cap);
          if (imgModalCap) imgModalCap.textContent = cap;
          imgModal.classList.add("is-open");
          imgModal.setAttribute("aria-hidden", "false");
        });
      }
      var iclosers = imgModal.querySelectorAll("[data-close-img]");
      for (var ic = 0; ic < iclosers.length; ic++) {
        iclosers[ic].addEventListener("click", closeImgModal);
      }
      imgModal.addEventListener("click", function (e) {
        if (e.target === imgModal) closeImgModal();
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (modal && modal.classList.contains("is-open")) closeModal();
        if (imgModal && imgModal.classList.contains("is-open")) closeImgModal();
      }
    });
  });
})();
