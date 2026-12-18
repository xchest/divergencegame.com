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
    var sources = vid.querySelectorAll("source");
    for (var i = 0; i < sources.length; i++) {
      sources[i].parentNode.removeChild(sources[i]);
    }
    if (vid.getAttribute("src") !== src) {
      vid.setAttribute("src", src);
      vid.src = src;
      vid.load();
    }
  }

  function isMobilePortrait() {
    var w = window.innerWidth || document.documentElement.clientWidth || 0;
    var h = window.innerHeight || document.documentElement.clientHeight || 0;
    return w < 900 && h > w;
  }

  function isMobileViewport() {
    var w = window.innerWidth || document.documentElement.clientWidth || 0;
    var h = window.innerHeight || document.documentElement.clientHeight || 0;
    return Math.min(w, h) < 760;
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

    var allVids = document.querySelectorAll("video");
    for (var v = 0; v < allVids.length; v++) {
      allVids[v].addEventListener("play", function () {
        pauseOtherVideos(this);
      });
    }

    // Mobile automatic landscape cinema stage (only used on mobile screens to launch directly in landscape)
    var stage = document.getElementById("landscape-stage");
    var stageVideo = document.getElementById("landscape-stage-video");
    var stageTitle = document.getElementById("landscape-stage-title");
    var fsLocked = false;

    function closeLandscapeStage() {
      if (!stage) return;
      stage.classList.remove("is-open");
      stage.classList.remove("is-native-fs");
      stage.setAttribute("aria-hidden", "true");
      document.documentElement.classList.remove("stage-open");
      if (stageVideo) {
        stageVideo.pause();
        stageVideo.removeAttribute("src");
        stageVideo.load();
      }
      if (fsLocked) {
        fsLocked = false;
        try {
          if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
        } catch (e) {}
      }
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(function () {});
        }
      } catch (e) {}
    }

    function openLandscapeStage(src, poster, title) {
      if (!stage || !stageVideo) return false;
      pauseOtherVideos(stageVideo);
      if (stageTitle) stageTitle.textContent = title || "Official Trailer";
      setVideoSource(stageVideo, src, poster);
      stageVideo.muted = false;
      stage.classList.add("is-open");
      stage.setAttribute("aria-hidden", "false");
      document.documentElement.classList.add("stage-open");

      // On Android Chrome, try native fullscreen + landscape orientation lock;
      // on iOS Safari (where lock is unsupported), CSS automatically rotates 90deg in portrait and 0deg when physically turned.
      try {
        var reqFs = stage.requestFullscreen || stage.webkitRequestFullscreen;
        if (reqFs && screen.orientation && typeof screen.orientation.lock === "function") {
          var fsRes = reqFs.call(stage);
          if (fsRes && fsRes.then) {
            fsRes.then(function () {
              return screen.orientation.lock("landscape").then(function () {
                fsLocked = true;
                stage.classList.add("is-native-fs");
              });
            }).catch(function () {});
          }
        }
      } catch (e) {}

      var p = stageVideo.play();
      if (p && p.catch) p.catch(function () {});
      return true;
    }

    if (stage) {
      var sClosers = stage.querySelectorAll("[data-close-stage]");
      for (var sc = 0; sc < sClosers.length; sc++) {
        sClosers[sc].addEventListener("click", closeLandscapeStage);
      }
      document.addEventListener("fullscreenchange", function () {
        if (!document.fullscreenElement && stage.classList.contains("is-native-fs")) {
          closeLandscapeStage();
        }
      });
    }

    // Play a trailer on the original page (inline on desktop; auto-landscape on mobile portrait)
    function playTrailerFromTrigger(triggerEl) {
      var src = triggerEl.getAttribute("data-open-trailer");
      var poster = triggerEl.getAttribute("data-trailer-poster") || "";
      var isCz = document.documentElement.classList.contains("lang-cz");
      var title = (isCz && triggerEl.getAttribute("data-trailer-title-cz")) || triggerEl.getAttribute("data-trailer-title") || "Official Trailer";

      // Mobile portrait: launch directly in landscape so it fills the whole screen instead of a tiny strip
      if (isMobilePortrait() && stage && stageVideo) {
        openLandscapeStage(src, poster, title);
        return;
      }

      // 1) If trigger targets an on-page inline slot (e.g. azimgame.com banner inline player)
      var inlineId = triggerEl.getAttribute("data-inline-target");
      if (inlineId) {
        var box = document.getElementById(inlineId);
        if (box) {
          var vid = box.querySelector("video");
          var lbl = box.querySelector("[data-inline-title]");
          if (lbl) lbl.textContent = title;
          box.classList.add("is-open");
          box.setAttribute("aria-hidden", "false");
          if (vid) {
            pauseOtherVideos(vid);
            setVideoSource(vid, src, poster);
            vid.muted = false;
            var pr1 = vid.play();
            if (pr1 && pr1.catch) pr1.catch(function () {});
          }
          box.scrollIntoView({ behavior: "smooth", block: "nearest" });
          return;
        }
      }

      // 2) If page has an on-page #trailer theater section (chronotowngame.com / divergencegame.com)
      var theater = document.getElementById("trailer");
      if (theater) {
        var group = theater.querySelector("[data-trailer-group]");
        var tv = group ? group.querySelector("video") : theater.querySelector("video");
        if (group) {
          var gbtns = group.querySelectorAll("[data-trailer-switch]");
          for (var b = 0; b < gbtns.length; b++) {
            var match = gbtns[b].getAttribute("data-src") === src;
            gbtns[b].classList.toggle("is-active", match);
            gbtns[b].setAttribute("aria-pressed", match ? "true" : "false");
          }
        }
        if (tv) {
          pauseOtherVideos(tv);
          setVideoSource(tv, src, poster);
          tv.muted = false;
          var anchor = group || theater;
          var y = anchor.getBoundingClientRect().top + window.scrollY - 84;
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
          var pr2 = tv.play();
          if (pr2 && pr2.catch) pr2.catch(function () {});
          return;
        }
      }

      // Fallback to stage if no inline target exists
      if (stage && stageVideo) {
        openLandscapeStage(src, poster, title);
      }
    }

    var triggers = document.querySelectorAll("[data-open-trailer]");
    for (var j = 0; j < triggers.length; j++) {
      triggers[j].addEventListener("click", function (e) {
        e.preventDefault();
        playTrailerFromTrigger(this);
      });
    }

    // Close button on azimgame.com inline banner players
    var inlineClosers = document.querySelectorAll("[data-close-inline]");
    for (var icl = 0; icl < inlineClosers.length; icl++) {
      inlineClosers[icl].addEventListener("click", function () {
        var box = this.closest(".inline-player");
        if (!box) return;
        var v = box.querySelector("video");
        if (v) v.pause();
        box.classList.remove("is-open");
        box.setAttribute("aria-hidden", "true");
      });
    }

    // Dual-trailer switcher (Cinematic vs Gameplay) right on the page
    var switchers = document.querySelectorAll("[data-trailer-switch]");
    for (var s = 0; s < switchers.length; s++) {
      switchers[s].addEventListener("click", function () {
        var group = this.closest("[data-trailer-group]");
        if (!group) return;
        var vid = group.querySelector("video");
        var src = this.getAttribute("data-src");
        var poster = this.getAttribute("data-poster");
        var isCz = document.documentElement.classList.contains("lang-cz");
        var title = (isCz && this.getAttribute("data-title-cz")) || this.getAttribute("data-title") || this.textContent.trim();

        var gbtns = group.querySelectorAll("[data-trailer-switch]");
        for (var b = 0; b < gbtns.length; b++) {
          var on = gbtns[b] === this;
          gbtns[b].classList.toggle("is-active", on);
          gbtns[b].setAttribute("aria-pressed", on ? "true" : "false");
        }
        if (vid) {
          setVideoSource(vid, src, poster);
        }

        // On mobile portrait, tapping Cinematic / Gameplay launches directly in landscape
        if (isMobilePortrait() && stage && stageVideo) {
          openLandscapeStage(src, poster, title);
          return;
        }

        if (vid) {
          pauseOtherVideos(vid);
          var pr = vid.play();
          if (pr && pr.catch) pr.catch(function () {});
        }
      });
    }

    // If user taps Play directly on the inline cinema-box video on a mobile portrait phone, launch landscape automatically
    var cinemaVideos = document.querySelectorAll(".cinema-box video");
    for (var cv = 0; cv < cinemaVideos.length; cv++) {
      cinemaVideos[cv].addEventListener("play", function () {
        if (isMobilePortrait() && stage && stageVideo && !stage.classList.contains("is-open")) {
          var src = this.getAttribute("src") || this.currentSrc;
          var poster = this.getAttribute("poster") || "";
          var activeTab = document.querySelector("[data-trailer-switch].is-active");
          var isCz = document.documentElement.classList.contains("lang-cz");
          var title = activeTab
            ? ((isCz && activeTab.getAttribute("data-title-cz")) || activeTab.getAttribute("data-title") || activeTab.textContent.trim())
            : "Official Trailer";
          this.pause();
          openLandscapeStage(src, poster, title);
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
        if (stage && stage.classList.contains("is-open")) closeLandscapeStage();
        if (imgModal && imgModal.classList.contains("is-open")) closeImgModal();
      }
    });
  });
})();
