(() => {
  "use strict";

  const root = document.documentElement;
  const titleEn = document.title;
  const titleCz = document.querySelector("title")?.dataset.cz || titleEn;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const hasModifiers = event => event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button > 0;
  const focus = el => el?.focus({ preventScroll: true });
  const key = "azim_games_lang";
  const nav = $("#site-menu");
  const toggle = $("[data-menu-toggle]");
  const menuWidth = matchMedia("(max-width: 900px)");
  const stage = $("#landscape-stage");
  const gallery = $("#img-modal");
  const stageVideo = $("#landscape-stage-video");
  const controls = all("[data-trailer-switch]");
  const cinema = $(".cinema-box video");
  const cover = $(".cinema-cover");
  const movies = all("video");
  const isPortrait = () => innerWidth < 900 && innerHeight > innerWidth;
  const triggerFor = new WeakMap();
  let dialog = null;
  let launcher = null;
  let lang = "en";
  let nativeStage = false;
  let locked = false;
  let session = 0;

  function local(data, name) {
    return (lang === "cz" && data[name + "Cz"]) || data[name + "En"] || data[name] || "";
  }

  function movieTitle(trigger) {
    return local(trigger.dataset, "trailerTitle") || local(trigger.dataset, "title");
  }

  function labelVideo(vid, el) {
    const title = movieTitle(el);
    vid.setAttribute("aria-label", title);
    const label = $("[data-inline-title], .landscape-stage-title", vid.parentElement);
    if (label) label.textContent = title;
  }

  function setLang(value, persist = false) {
    lang = value === "cz" ? "cz" : "en";
    root.classList.toggle("lang-cz", lang === "cz");
    root.lang = lang === "cz" ? "cs" : "en";
    document.title = lang === "cz" ? titleCz : titleEn;
    all("[data-set-lang]").forEach(el => {
      const current = el.dataset.setLang === lang;
      el.classList.toggle("is-active", current);
      el.setAttribute("aria-pressed", String(current));
    });
    all("[data-label-cz]").forEach(el => {
      if (!el.dataset.labelEn) el.dataset.labelEn = el.getAttribute("aria-label");
      el.setAttribute("aria-label", local(el.dataset, "label"));
    });
    all("[data-placeholder-cz]").forEach(el => {
      el.setAttribute("placeholder", lang === "cz" ? el.dataset.placeholderCz : el.dataset.placeholderEn);
    });
    if (typeof updateManualFilter === "function") updateManualFilter();
    movies.forEach(vid => {
      const trigger = triggerFor.get(vid);
      if (trigger) labelVideo(vid, trigger);
    });
    if (persist) {
      try { localStorage.setItem(key, lang); } catch { /* Storage is optional. */ }
    }
  }

  function menu(open, restore = false) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (restore) focus(toggle);
  }

  function hideMenu(restore = false) {
    if (nav.classList.contains("is-open")) menu(false, restore);
  }

  toggle.addEventListener("click", () => menu(!nav.classList.contains("is-open")));
  all("[data-set-lang]").forEach(el => el.addEventListener("click", () => {
    setLang(el.dataset.setLang, true);
    hideMenu(true);
  }));
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) hideMenu();
  });
  document.addEventListener("click", event => {
    if (!event.target.closest("header")) hideMenu();
  });
  document.addEventListener("focusin", event => {
    if (dialog && !dialog.contains(event.target)) focus($("button", dialog));
    if (!event.target.closest("header")) hideMenu();
  });
  if (menuWidth.addEventListener) menuWidth.addEventListener("change", () => hideMenu());

  function openDialog(node, trigger) {
    if (dialog) closeDialog();
    dialog = node;
    launcher = trigger;
    node.classList.add("is-open");
    node.setAttribute("aria-hidden", "false");
    root.classList.add("stage-open");
    focus($("button", node));
    for (const other of all("body > header, body > main, body > footer")) other.inert = true;
  }

  function clearMovie(vid) {
    triggerFor.delete(vid);
    vid.pause();
    vid.removeAttribute("src");
    vid.removeAttribute("poster");
    vid.load();
    $("[data-video-error]", vid.parentElement).hidden = true;
  }

  function closeDialog() {
    if (!dialog) return;
    const old = dialog;
    const origin = launcher;
    let exiting;
    dialog = null;
    if (old === stage) {
      session++;
      clearMovie(stageVideo);
      if (locked) screen.orientation?.unlock?.();
      locked = false;
      nativeStage = false;
      if (document.fullscreenElement === stage) exiting = document.exitFullscreen();
    }
    old.classList.remove("is-open");
    root.classList.remove("stage-open");
    for (const other of all("body > header, body > main, body > footer")) other.inert = false;
    // Chromium keeps the rest of the document inert until native fullscreen exit completes.
    const restore = () => {
      if (!dialog && origin?.isConnected && (document.activeElement === document.body ||
          old.contains(document.activeElement))) focus(origin);
    };
    if (exiting) exiting.then(restore, restore);
    else restore();
    launcher = null;
    old.setAttribute("aria-hidden", "true");
    if (old === gallery) $("#img-modal-pic").removeAttribute("src");
  }

  function closeInline(box, restore) {
    const vid = $("video", box);
    const trigger = triggerFor.get(vid);
    clearMovie(vid);
    box.classList.remove("is-open");
    if (restore) focus(trigger);
    box.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (dialog) closeDialog();
      else if (nav.classList.contains("is-open")) hideMenu(true);
      else {
        const panel = $(".inline-player.is-open");
        if (panel) closeInline(panel, true);
      }
    }
    if (dialog && event.key === "Tab") {
      const items = all("button, a[href], video[controls]", dialog).filter(el => el.getClientRects().length);
      const first = items[0], last = items[items.length - 1];
      if ((event.shiftKey && document.activeElement === first) ||
          (!event.shiftKey && document.activeElement === last && last.tagName !== "VIDEO")) {
        event.preventDefault();
        focus(event.shiftKey ? last : first);
      }
    }
  });

  all("[data-close-stage], [data-close-img]").forEach(el => el.addEventListener("click", closeDialog));
  all("[data-close-inline]").forEach(el => el.addEventListener("click", () => closeInline(el.closest(".inline-player"), true)));
  if (gallery) {
    const picture = $("#img-modal-pic");
    const error = $("[data-image-error]", gallery);
    gallery.addEventListener("click", event => { if (event.target === gallery) closeDialog(); });
    picture.addEventListener("load", () => {
      if (dialog === gallery && launcher) delete launcher.dataset.retryImage;
    });
    picture.addEventListener("error", () => {
      if (dialog !== gallery || !picture.hasAttribute("src")) return;
      if (launcher) launcher.dataset.retryImage = "1";
      picture.hidden = true;
      error.hidden = false;
    });
    all("[data-zoom-img]").forEach(link => {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", event => {
        if (hasModifiers(event)) return;
        event.preventDefault();
        movies.forEach(vid => vid.pause());
        const cap = local(link.dataset, "zoomCap");
        $("#img-modal-cap").textContent = cap;
        error.hidden = true;
        picture.hidden = false;
        // Retry an unavailable URL even if the embedded browser cached the failed request.
        const address = new URL(link.dataset.zoomImg, document.baseURI);
        if (link.dataset.retryImage) address.searchParams.set("retry", String(Date.now()));
        picture.src = address.href;
        openDialog(gallery, link);
      });
    });
  }

  function showError(vid) {
    if (!vid.getAttribute("src")) return;
    const alert = $("[data-video-error]", vid.parentElement);
    $("[data-video-link]", alert).href = vid.src;
    alert.hidden = false;
  }

  function choose(el) {
    if (!el) return { src: "", poster: "" };
    const src = el.dataset.openTrailer || el.dataset.src || el.getAttribute("href") || "";
    const poster = el.dataset.trailerPoster || el.dataset.poster || $("img", el)?.getAttribute("src") || "";
    controls.forEach(tab => {
      const on = tab.dataset.src === src;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-pressed", String(on));
    });
    // Keep the link usable before the script loads and after closing a portrait video.
    if (cinema) {
      cover.href = src;
      $("img", cover).setAttribute("src", poster);
      const tEn = el.dataset.trailerTitle || el.dataset.title || "Official Trailer";
      const tCz = el.dataset.trailerTitleCz || el.dataset.titleCz || tEn;
      cover.dataset.labelEn = "Play " + tEn;
      cover.dataset.labelCz = "Přehrát " + tCz;
      cover.setAttribute("aria-label", local(cover.dataset, "label"));
      triggerFor.set(cinema, el);
      labelVideo(cinema, el);
      $("[data-video-error]", cinema.parentElement).hidden = true;
    }
    return { src, poster };
  }

  function play(vid, trigger, src, poster, retry = false) {
    movies.forEach(other => { if (other !== vid) other.pause(); });
    triggerFor.set(vid, trigger);
    labelVideo(vid, trigger);
    const alert = $("[data-video-error]", vid.parentElement);
    alert.hidden = true;
    if (vid.getAttribute("src") !== src || retry || vid.error) {
      vid.poster = poster;
      vid.src = src;
      vid.load();
    } else if (vid.ended) {
      vid.currentTime = 0;
    }
    vid.play()?.catch(error => {
      if (error.name !== "AbortError" && vid.getAttribute("src") === src) showError(vid);
    });
  }

  function openStage(launcher, trigger, src, poster) {
    // WebKit can deliver a second MediaError to the embedded player after the
    // foreground player has recovered. Only the foreground player owns the file.
    if (cinema) {
      cinema.pause();
      cinema.removeAttribute("src");
      cinema.removeAttribute("poster");
      cinema.load();
      cinema.hidden = true;
      cover.hidden = false;
      $("[data-video-error]", cinema.parentElement).hidden = true;
    }
    openDialog(stage, launcher === cinema ? cover : launcher);
    const ticket = ++session;
    play(stageVideo, trigger, src, poster);
    // Keep the rotated CSS player on browsers that decline native fullscreen or orientation lock.
    if (!stage.requestFullscreen || !document.fullscreenEnabled) return;
    stage.requestFullscreen().then(async () => {
      if (session !== ticket || dialog !== stage || document.fullscreenElement !== stage) return;
      nativeStage = true;
      if (!screen.orientation?.lock) return;
      await screen.orientation.lock("landscape");
      if (ticket === session && dialog === stage) locked = true;
      else if (dialog !== stage) screen.orientation.unlock();
    }).catch(() => { /* CSS handles both orientations. */ });
  }

  document.addEventListener("fullscreenchange", () => {
    if (nativeStage && dialog === stage && !document.fullscreenElement) closeDialog();
  });

  const activeTrailer = () => $(".trailer-tab.is-active") || cover;

  function launch(el) {
    const target = el === cover ? activeTrailer() : el;
    const { src, poster } = choose(target);
    const panel = el.dataset.inlineTarget ? document.getElementById(el.dataset.inlineTarget) : null;
    all(".inline-player.is-open").forEach(box => {
      if (box !== panel || isPortrait()) closeInline(box, false);
    });
    if (isPortrait()) {
      openStage(el, target, src, poster);
      return;
    }
    if (panel) {
      panel.classList.add("is-open");
      panel.setAttribute("aria-hidden", "false");
      play($("video", panel), el, src, poster);
      focus($("[data-close-inline]", panel));
      panel.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else if (cinema) {
      cover.hidden = true;
      cinema.hidden = false;
      play(cinema, target, src, poster);
      if (el === cover || el.hasAttribute("data-open-trailer")) focus(cinema);
      cinema.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }

  all("[data-open-trailer], [data-trailer-switch], .cinema-cover").forEach(el => el.addEventListener("click", event => {
    if (hasModifiers(event)) return;
    event.preventDefault();
    launch(el);
  }));
  all("[data-zoom-img], [data-trailer-switch], .cinema-cover").forEach(el => el.addEventListener("keydown", event => {
    if (event.key !== " " || event.repeat) return;
    event.preventDefault();
    el.click();
  }));
  movies.forEach(vid => {
    vid.addEventListener("error", () => { if (vid.error) showError(vid); });
    vid.addEventListener("playing", () => { $("[data-video-error]", vid.parentElement).hidden = true; });
    vid.addEventListener("play", () => {
      movies.forEach(other => { if (other !== vid) other.pause(); });
      if (vid === cinema && isPortrait() && !dialog) {
        vid.pause();
        const tab = activeTrailer();
        const tSrc = tab.dataset.src || tab.getAttribute("href");
        const tPoster = tab.dataset.poster || $("img", tab)?.getAttribute("src") || "";
        openStage(vid, tab, tSrc, tPoster);
      }
    });
    $("[data-retry]", vid.parentElement).addEventListener("click", () => {
      const trigger = triggerFor.get(vid);
      if (!trigger) return;
      focus(vid);
      play(vid, trigger, vid.getAttribute("src"), vid.poster, true);
    });
  });
  if (cinema) triggerFor.set(cinema, controls[0] || cover);

  // Accent-insensitive live manual search (herni-manual Pravidlo 15.1)
  const searchWrap = $("[data-manual-search-wrap]");
  const searchInput = $("#manual-search-input");
  const searchStatus = $("#manual-search-status");
  const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  function updateManualFilter() {
    if (!searchInput) return;
    const q = norm(searchInput.value);
    const cards = all("main article.prose-card");
    if (!q) {
      cards.forEach(c => { c.hidden = false; });
      all(".faq-item").forEach(d => { d.hidden = false; });
      if (searchStatus) searchStatus.textContent = "";
      return;
    }
    let shown = 0;
    cards.forEach(card => {
      const faqs = all(".faq-item", card);
      if (faqs.length) {
        let faqHits = 0;
        faqs.forEach(d => {
          const hit = norm(d.textContent).includes(q);
          d.hidden = !hit;
          if (hit) { d.open = true; faqHits++; }
        });
        const cardHit = faqHits > 0 || norm($("h2", card)?.textContent).includes(q);
        card.hidden = !cardHit;
        if (cardHit) shown++;
      } else {
        const hit = norm(card.textContent).includes(q);
        card.hidden = !hit;
        if (hit) shown++;
      }
    });
    if (searchStatus) {
      searchStatus.textContent = lang === "cz"
        ? (shown ? `Nalezeno sekcí: ${shown}` : "Žádná sekce neodpovídá dotazu.")
        : (shown ? `Matching sections: ${shown}` : "No matching sections found.");
    }
  }
  if (searchWrap && searchInput) {
    searchWrap.hidden = false;
    searchInput.addEventListener("input", updateManualFilter);
  }

  let initial = "en";
  try { initial = localStorage.getItem(key) || "en"; } catch { /* Use default language. */ }
  setLang(initial);
  if (menuWidth.matches && nav.matches(":target")) menu(true);
  root.classList.add("js");
})();
