(function () {
  "use strict";

  const data = window.PHONO_CATALOG;
  if (!data) return;

  const PAGE_SIZE = 18;
  const STORAGE_KEY = "phono_print_tegal_favs_v1";
  const ARTICLES_STORAGE_KEY = "phono_admin_articles_v1";
  const ARTICLES_PREVIEW_KEY = "phono_articles_preview_v1";

  const state = {
    collection: "all",
    category: "",
    query: "",
    sort: "default",
    visibleLimit: PAGE_SIZE,
    favorites: loadFavorites(),
    modalSlug: null,
    modalTier: "reguler",
    docModalIndex: null,
    docCategory: "all",
    githubRawBase: "",
    articles: (data.DOCUMENTATION_GALLERY || []).slice(),
  };

  function attachPublicImgFallback(imgEl, url) {
    const clean = String(url || "").trim();
    if (imgEl.dataset) imgEl.dataset.triedRaw = "";
    imgEl.src = clean;
    imgEl.onerror = function () {
      if (
        (!imgEl.dataset || imgEl.dataset.triedRaw !== "1") &&
        state.githubRawBase &&
        clean &&
        !/^https?:|^data:/i.test(clean)
      ) {
        if (imgEl.dataset) imgEl.dataset.triedRaw = "1";
        imgEl.src = state.githubRawBase + clean.replace(/^\/+/, "");
        return;
      }
      imgEl.onerror = null;
    };
  }

  // DOM References
  const el = {
    collectionPills: document.getElementById("collectionPills"),
    categoryDropdown: document.getElementById("categoryDropdown"),
    categoryTrigger: document.getElementById("categoryTrigger"),
    categoryLabel: document.getElementById("categoryLabel"),
    categoryMenu: document.getElementById("categoryMenu"),
    sortDropdown: document.getElementById("sortDropdown"),
    sortTrigger: document.getElementById("sortTrigger"),
    sortLabel: document.getElementById("sortLabel"),
    sortMenu: document.getElementById("sortMenu"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    activeFilterBar: document.getElementById("activeFilterBar"),
    activeFilterText: document.getElementById("activeFilterText"),
    resetFilterBtn: document.getElementById("resetFilterBtn"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    catalogCounter: document.getElementById("catalogCounter"),
    themesGrid: document.getElementById("themesGrid"),
    emptyState: document.getElementById("emptyState"),
    loadMoreWrap: document.getElementById("loadMoreWrap"),
    loadProgressText: document.getElementById("loadProgressText"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
    showAllBtn: document.getElementById("showAllBtn"),
    featuresGrid: document.getElementById("featuresGrid"),
    pricingGrid: document.getElementById("pricingGrid"),
    printingGrid: document.getElementById("printingGrid"),
    docsFilterPills: document.getElementById("docsFilterPills"),
    docsGalleryGrid: document.getElementById("docsGalleryGrid"),
    servicesGrid: document.getElementById("servicesGrid"),
    stepsGrid: document.getElementById("stepsGrid"),
    faqList: document.getElementById("faqList"),
    headerFavBtn: document.getElementById("headerFavBtn"),
    mobileDockFavBtn: document.getElementById("mobileDockFavBtn"),
    headerFavCount: document.getElementById("headerFavCount"),
    mobileFavCount: document.getElementById("mobileFavCount"),
    previewModal: document.getElementById("previewModal"),
    modalCategory: document.getElementById("modalCategory"),
    modalTitle: document.getElementById("modalTitle"),
    modalImage: document.getElementById("modalImage"),
    modalHint: document.getElementById("modalHint"),
    modalDemoLink: document.getElementById("modalDemoLink"),
    modalOrderLink: document.getElementById("modalOrderLink"),
    modalFavBtn: document.getElementById("modalFavBtn"),
    modalCopyBtn: document.getElementById("modalCopyBtn"),
    modalPrevBtn: document.getElementById("modalPrevBtn"),
    modalNextBtn: document.getElementById("modalNextBtn"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    favoritesDrawer: document.getElementById("favoritesDrawer"),
    drawerCloseBtn: document.getElementById("drawerCloseBtn"),
    favoritesList: document.getElementById("favoritesList"),
    drawerFooter: document.getElementById("drawerFooter"),
    drawerWaLink: document.getElementById("drawerWaLink"),
    drawerCopyListBtn: document.getElementById("drawerCopyListBtn"),
    drawerClearBtn: document.getElementById("drawerClearBtn"),
    docModal: document.getElementById("docModal"),
    docModalCategory: document.getElementById("docModalCategory"),
    docModalTitle: document.getElementById("docModalTitle"),
    docModalImage: document.getElementById("docModalImage"),
    docModalSpecs: document.getElementById("docModalSpecs"),
    docModalArticle: document.getElementById("docModalArticle"),
    docModalLink: document.getElementById("docModalLink"),
    docModalPrevBtn: document.getElementById("docModalPrevBtn"),
    docModalNextBtn: document.getElementById("docModalNextBtn"),
    docModalCloseBtn: document.getElementById("docModalCloseBtn"),
    copyAddressBtn: document.getElementById("copyAddressBtn"),
    backToTopBtn: document.getElementById("backToTopBtn"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;

  const FEATURE_ICONS = {
    phone:
      '<rect x="5" y="2" width="14" height="20" rx="2" ry="2" /><line x1="12" y1="18" x2="12.01" y2="18" />',
    image:
      '<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />',
    clock:
      '<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />',
    heart:
      '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />',
    music:
      '<path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />',
    gift:
      '<polyline points="20 12 20 22 4 22 4 12" /><rect x="2" y="7" width="20" height="5" /><line x1="12" y1="22" x2="12" y2="7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />',
    map:
      '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />',
    qr:
      '<rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2M19 14h2" />',
    book:
      '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />',
    message:
      '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />',
    users:
      '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />',
    send:
      '<line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />',
    video:
      '<polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" />',
  };

  function loadFavorites() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveFavorites() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
    } catch (_err) {
      // Ignore storage errors in restricted environments
    }
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.toast.hidden = true;
    }, 2400);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast(successMsg);
        })
        .catch(function () {
          fallbackCopy(text, successMsg);
        });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (_err) {
      showToast("Gagal menyalin teks");
    }
    document.body.removeChild(area);
  }

  function hydrateStateFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get("s") || "";
      const query = params.get("q") || "";
      if (cat && data.CATEGORY_META[cat]) {
        state.category = cat;
      }
      if (query) {
        state.query = query;
        el.searchInput.value = query;
        el.searchClearBtn.hidden = false;
      }
    } catch (_err) {
      // Safe no-op on malformed URLs
    }
  }

  function syncUrlParams() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("sr", data.BRAND.resellerSlug);
      if (state.category) {
        url.searchParams.set("s", state.category);
      } else {
        url.searchParams.delete("s");
      }
      if (state.query.trim()) {
        url.searchParams.set("q", state.query.trim());
      } else {
        url.searchParams.delete("q");
      }
      window.history.replaceState({}, "", url.toString());
    } catch (_err) {
      // Ignore history API restrictions on file://
    }
  }

  function getFilteredThemes() {
    const q = state.query.trim().toLowerCase();

    const filtered = data.THEMES.filter(function (theme) {
      if (state.category && theme.category !== state.category) {
        return false;
      }
      if (!state.category && state.collection !== "all" && theme.collection !== state.collection) {
        return false;
      }
      if (q) {
        const haystack = (
          theme.name +
          " " +
          theme.categoryLabel +
          " " +
          theme.friendlyCategory +
          " " +
          theme.hint
        ).toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = filtered.slice();
    if (state.sort === "name-asc") {
      sorted.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });
    } else if (state.sort === "name-desc") {
      sorted.sort(function (a, b) {
        return b.name.localeCompare(a.name);
      });
    } else if (state.sort === "featured") {
      sorted.sort(function (a, b) {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return a.index - b.index;
      });
    }
    return sorted;
  }

  function renderCollectionPills() {
    const counts = { all: data.THEMES.length };
    data.THEMES.forEach(function (t) {
      counts[t.collection] = (counts[t.collection] || 0) + 1;
    });

    el.collectionPills.innerHTML = "";
    data.COLLECTIONS.forEach(function (col) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "collection-pill" + (state.collection === col.id && !state.category ? " is-active" : "");
      btn.dataset.collection = col.id;

      const labelSpan = document.createElement("span");
      labelSpan.textContent = col.label;

      const countSpan = document.createElement("span");
      countSpan.className = "pill-count";
      countSpan.textContent = String(counts[col.id] || 0);

      btn.appendChild(labelSpan);
      btn.appendChild(countSpan);

      btn.addEventListener("click", function () {
        state.collection = col.id;
        state.category = "";
        syncDropdownSelection(el.categoryMenu, el.categoryLabel, "");
        state.visibleLimit = PAGE_SIZE;
        syncUrlParams();
        renderCollectionPills();
        renderCatalog();
      });

      el.collectionPills.appendChild(btn);
    });
  }

  function syncDropdownSelection(menuEl, labelEl, value) {
    if (!menuEl || !labelEl) return;
    let activeLabel = "";
    menuEl.querySelectorAll(".dropdown-option").forEach(function (opt) {
      const match = (opt.getAttribute("data-value") || "") === value;
      opt.classList.toggle("is-selected", match);
      opt.setAttribute("aria-selected", match ? "true" : "false");
      if (match) activeLabel = opt.textContent;
    });
    if (activeLabel) labelEl.textContent = activeLabel;
  }

  function closeAllDropdowns() {
    [
      { wrap: el.categoryDropdown, trigger: el.categoryTrigger, menu: el.categoryMenu },
      { wrap: el.sortDropdown, trigger: el.sortTrigger, menu: el.sortMenu },
    ].forEach(function (d) {
      if (!d.wrap || !d.trigger || !d.menu) return;
      d.wrap.classList.remove("is-open");
      d.trigger.setAttribute("aria-expanded", "false");
      d.menu.hidden = true;
    });
  }

  function toggleDropdown(wrapEl, triggerEl, menuEl) {
    if (!wrapEl || !triggerEl || !menuEl) return;
    const willOpen = menuEl.hidden;
    closeAllDropdowns();
    if (willOpen) {
      wrapEl.classList.add("is-open");
      triggerEl.setAttribute("aria-expanded", "true");
      menuEl.hidden = false;
    }
  }

  function renderCategoryDropdown() {
    const counts = {};
    data.THEMES.forEach(function (t) {
      counts[t.category] = (counts[t.category] || 0) + 1;
    });

    el.categoryMenu.innerHTML = "";
    const allLi = document.createElement("li");
    allLi.setAttribute("role", "option");
    allLi.className = "dropdown-option";
    allLi.setAttribute("data-value", "");
    allLi.textContent = "Semua Kategori (" + data.THEMES.length + ")";
    el.categoryMenu.appendChild(allLi);

    Object.keys(data.CATEGORY_META).forEach(function (slug) {
      const meta = data.CATEGORY_META[slug];
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.className = "dropdown-option";
      li.setAttribute("data-value", slug);
      li.textContent = meta.label + " — " + meta.friendlyName + " (" + (counts[slug] || 0) + ")";
      el.categoryMenu.appendChild(li);
    });

    syncDropdownSelection(el.categoryMenu, el.categoryLabel, state.category);
  }

  function isFavorite(slug) {
    return state.favorites.indexOf(slug) !== -1;
  }

  function toggleFavorite(slug) {
    const idx = state.favorites.indexOf(slug);
    if (idx === -1) {
      state.favorites.push(slug);
      showToast("Disimpan ke daftar Favorit");
      if (window.PHONO_SOUND) window.PHONO_SOUND.playUiSfx("fav");
    } else {
      state.favorites.splice(idx, 1);
      showToast("Dihapus dari daftar Favorit");
      if (window.PHONO_SOUND) window.PHONO_SOUND.playUiSfx("unfav");
    }
    saveFavorites();
    updateFavoriteCounters();
    renderCatalog();
    if (!el.previewModal.hidden && state.modalSlug === slug) {
      syncModalFavButton(slug);
    }
    if (!el.favoritesDrawer.hidden) {
      renderFavoritesDrawer();
    }
  }

  function updateFavoriteCounters() {
    const count = String(state.favorites.length);
    el.headerFavCount.textContent = count;
    el.mobileFavCount.textContent = count;
  }

  function createThemeCard(theme) {
    const saved = isFavorite(theme.slug);
    const card = document.createElement("article");
    card.className = "theme-card";

    const media = document.createElement("div");
    media.className = "card-media";

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "card-preview-trigger";
    previewBtn.setAttribute("aria-label", "Lihat preview tema " + theme.name);
    previewBtn.addEventListener("click", function () {
      openPreviewModal(theme.slug);
    });

    const img = document.createElement("img");
    img.src = theme.imageUrl;
    img.alt = "Preview desain undangan digital " + theme.name;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("load", function () {
      media.classList.add("is-loaded");
    });
    img.addEventListener("error", function () {
      media.classList.add("is-loaded");
    });
    if (img.complete) {
      media.classList.add("is-loaded");
    }
    previewBtn.appendChild(img);

    const badgesLeft = document.createElement("div");
    badgesLeft.className = "card-badges-left";

    const catBadge = document.createElement("span");
    catBadge.className = "card-cat-badge";
    catBadge.textContent = theme.categoryLabel;
    badgesLeft.appendChild(catBadge);

    if (theme.isFeatured) {
      const popBadge = document.createElement("span");
      popBadge.className = "card-featured-badge";
      popBadge.textContent = "Populer";
      badgesLeft.appendChild(popBadge);
    }

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.className = "btn-card-fav" + (saved ? " is-saved" : "");
    favBtn.setAttribute("aria-label", (saved ? "Hapus " : "Simpan ") + theme.name + " dari favorit");
    favBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    favBtn.innerHTML =
      '<svg class="icon-sm" viewBox="0 0 24 24" fill="' +
      (saved ? "currentColor" : "none") +
      '" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    favBtn.addEventListener("click", function () {
      toggleFavorite(theme.slug);
    });

    const hoverPill = document.createElement("span");
    hoverPill.className = "card-hover-pill";
    hoverPill.textContent = "Lihat Preview";

    media.appendChild(previewBtn);
    media.appendChild(badgesLeft);
    media.appendChild(favBtn);
    media.appendChild(hoverPill);

    const body = document.createElement("div");
    body.className = "card-body";

    const titleRow = document.createElement("div");
    titleRow.className = "card-title-row";

    const headLine = document.createElement("div");
    headLine.className = "card-head-line";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = theme.name;

    const pricePill = document.createElement("span");
    pricePill.className = "card-price-pill";
    pricePill.textContent = "Mulai Rp80rb";

    headLine.appendChild(title);
    headLine.appendChild(pricePill);

    const hint = document.createElement("p");
    hint.className = "card-hint";
    hint.textContent = theme.hint + " • Selesai 1–2 Hari";

    titleRow.appendChild(headLine);
    titleRow.appendChild(hint);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const orderBtn = document.createElement("a");
    orderBtn.className = "btn-card-order";
    orderBtn.href = theme.orderUrl;
    orderBtn.target = "_blank";
    orderBtn.rel = "noopener noreferrer";
    orderBtn.textContent = "Pesan WA";

    const demoBtn = document.createElement("a");
    demoBtn.className = "btn-card-demo";
    demoBtn.href = theme.demoUrl;
    demoBtn.target = "_blank";
    demoBtn.rel = "noopener noreferrer";
    demoBtn.textContent = "Live Demo ↗";

    actions.appendChild(orderBtn);
    actions.appendChild(demoBtn);

    body.appendChild(titleRow);
    body.appendChild(actions);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function renderCatalog() {
    const filtered = getFilteredThemes();
    const total = filtered.length;
    const shownCount = Math.min(state.visibleLimit, total);
    const visibleThemes = filtered.slice(0, shownCount);

    const activeParts = [];
    if (state.category && data.CATEGORY_META[state.category]) {
      activeParts.push("Kategori: " + data.CATEGORY_META[state.category].label);
    } else if (state.collection !== "all") {
      const colObj = data.COLLECTIONS.find(function (c) {
        return c.id === state.collection;
      });
      if (colObj) activeParts.push("Gaya: " + colObj.label);
    }
    if (state.query.trim()) {
      activeParts.push('Kata kunci: "' + state.query.trim() + '"');
    }

    if (activeParts.length > 0) {
      el.activeFilterBar.hidden = false;
      el.activeFilterText.textContent =
        "Filter aktif — " + activeParts.join(" • ") + " (" + total + " tema ditemukan)";
    } else {
      el.activeFilterBar.hidden = true;
    }

    el.catalogCounter.textContent =
      total === 0
        ? "0 tema ditemukan"
        : "Menampilkan " + shownCount + " dari " + total + " tema";

    el.themesGrid.innerHTML = "";
    if (total === 0) {
      el.emptyState.hidden = false;
      el.loadMoreWrap.hidden = true;
      return;
    }

    el.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();
    visibleThemes.forEach(function (theme) {
      fragment.appendChild(createThemeCard(theme));
    });
    el.themesGrid.appendChild(fragment);

    if (shownCount < total) {
      el.loadMoreWrap.hidden = false;
      const remaining = total - shownCount;
      const nextBatch = Math.min(PAGE_SIZE, remaining);
      el.loadProgressText.textContent =
        "Menampilkan " + shownCount + " dari " + total + " tema";
      el.loadMoreBtn.textContent = "Muat " + nextBatch + " Tema Lagi";
    } else {
      el.loadMoreWrap.hidden = true;
    }
  }

  function resetAllFilters() {
    state.collection = "all";
    state.category = "";
    state.query = "";
    state.sort = "default";
    state.visibleLimit = PAGE_SIZE;

    el.searchInput.value = "";
    el.searchClearBtn.hidden = true;
    syncDropdownSelection(el.categoryMenu, el.categoryLabel, "");
    syncDropdownSelection(el.sortMenu, el.sortLabel, "default");

    syncUrlParams();
    renderCollectionPills();
    renderCatalog();
  }

  function syncModalFavButton(slug) {
    const saved = isFavorite(slug);
    el.modalFavBtn.textContent = saved ? "♥ Tersimpan di Favorit" : "♡ Simpan ke Favorit";
    el.modalFavBtn.classList.toggle("is-saved", saved);
  }

  function syncModalOrderLink(theme) {
    if (!theme) return;
    const packageText =
      state.modalTier === "kilat"
        ? "Paket Kilat / Ekspres (s.d. Rp150.000)"
        : "Paket Reguler (Mulai Rp80.000)";
    const message =
      "Halo *" +
      data.BRAND.name +
      "*, saya tertarik memesan undangan digital tema *" +
      theme.name +
      "* — " +
      packageText +
      ".\n\nLink demo: " +
      theme.demoUrl;
    el.modalOrderLink.href = data.buildGeneralWaUrl(message);
  }

  function syncModalTierButtons() {
    document.querySelectorAll("[data-tier]").forEach(function (btn) {
      btn.classList.toggle("is-selected", btn.getAttribute("data-tier") === state.modalTier);
    });
  }

  function openPreviewModal(slug) {
    const theme = data.THEMES.find(function (t) {
      return t.slug === slug;
    });
    if (!theme) return;

    state.modalSlug = slug;
    el.modalCategory.textContent = theme.categoryLabel + " • " + theme.friendlyCategory;
    el.modalTitle.textContent = theme.name;
    el.modalImage.src = theme.imageUrl;
    el.modalImage.alt = "Preview desain undangan " + theme.name;
    el.modalHint.textContent = theme.hint;
    el.modalDemoLink.href = theme.demoUrl;
    syncModalTierButtons();
    syncModalOrderLink(theme);
    syncModalFavButton(slug);

    el.previewModal.hidden = false;
    document.body.style.overflow = "hidden";
    el.modalCloseBtn.focus();
    if (window.PHONO_SOUND) window.PHONO_SOUND.playUiSfx("open");
  }

  function closePreviewModal() {
    el.previewModal.hidden = true;
    state.modalSlug = null;
    if (el.favoritesDrawer.hidden && (!el.docModal || el.docModal.hidden)) {
      document.body.style.overflow = "";
    }
  }

  function navigateModal(direction) {
    if (!state.modalSlug) return;
    const list = getFilteredThemes();
    if (list.length === 0) return;
    const currentIdx = list.findIndex(function (t) {
      return t.slug === state.modalSlug;
    });
    const baseIdx = currentIdx === -1 ? 0 : currentIdx;
    const nextIdx = (baseIdx + direction + list.length) % list.length;
    openPreviewModal(list[nextIdx].slug);
  }

  function getPublishedArticles() {
    return (state.articles || []).filter(function (item) {
      return item && item.status !== "draft";
    });
  }

  function getFilteredDocsArticles() {
    const published = getPublishedArticles();
    if (state.docCategory === "all") return published;
    return published.filter(function (item) {
      return item.category === state.docCategory;
    });
  }

  function renderDocsFilterPills() {
    if (!el.docsFilterPills) return;
    const published = getPublishedArticles();
    const counts = { all: published.length };
    const categories = [];
    published.forEach(function (item) {
      if (item.category) {
        counts[item.category] = (counts[item.category] || 0) + 1;
        if (categories.indexOf(item.category) === -1) {
          categories.push(item.category);
        }
      }
    });

    if (state.docCategory !== "all" && categories.indexOf(state.docCategory) === -1) {
      state.docCategory = "all";
    }

    el.docsFilterPills.innerHTML = "";
    const pills = [{ id: "all", label: "Semua" }].concat(
      categories.map(function (c) {
        return { id: c, label: c };
      })
    );

    pills.forEach(function (pill) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "collection-pill" + (state.docCategory === pill.id ? " is-active" : "");

      const lbl = document.createElement("span");
      lbl.textContent = pill.label;

      const cnt = document.createElement("span");
      cnt.className = "pill-count";
      cnt.textContent = String(counts[pill.id] || 0);

      btn.appendChild(lbl);
      btn.appendChild(cnt);
      btn.addEventListener("click", function () {
        state.docCategory = pill.id;
        renderDocsFilterPills();
        renderDocsGallery();
      });

      el.docsFilterPills.appendChild(btn);
    });
  }

  function openDocModal(docIndex) {
    const gallery = getFilteredDocsArticles();
    const docItem = gallery[docIndex];
    if (!el.docModal || !docItem) return;

    state.docModalIndex = docIndex;
    el.docModalCategory.textContent =
      docItem.category +
      (docItem.readTime ? " • " + docItem.readTime : "") +
      " • Artikel " +
      (docIndex + 1) +
      " dari " +
      gallery.length;
    el.docModalTitle.textContent = docItem.title;
    attachPublicImgFallback(el.docModalImage, docItem.imageUrl);
    el.docModalImage.alt = docItem.title;

    if (el.docModalSpecs) {
      el.docModalSpecs.innerHTML = "";
      (docItem.specs || []).forEach(function (spec) {
        const chip = document.createElement("span");
        chip.className = "printing-chip";
        chip.textContent = spec;
        el.docModalSpecs.appendChild(chip);
      });
    }

    if (el.docModalArticle) {
      el.docModalArticle.innerHTML = "";
      const paragraphs = docItem.article && docItem.article.length ? docItem.article : [docItem.desc];
      paragraphs.forEach(function (para) {
        const p = document.createElement("p");
        p.textContent = para;
        el.docModalArticle.appendChild(p);
      });
    }

    el.docModalLink.href = docItem.href;
    el.docModalLink.textContent = docItem.ctaLabel;
    el.docModal.hidden = false;
    document.body.style.overflow = "hidden";
    el.docModalCloseBtn.focus();
    if (window.PHONO_SOUND) window.PHONO_SOUND.playUiSfx("open");
  }

  function closeDocModal() {
    if (!el.docModal) return;
    el.docModal.hidden = true;
    state.docModalIndex = null;
    if (el.previewModal.hidden && el.favoritesDrawer.hidden) {
      document.body.style.overflow = "";
    }
  }

  function navigateDocModal(direction) {
    const gallery = getFilteredDocsArticles();
    if (state.docModalIndex === null || gallery.length === 0) return;
    const nextIndex = (state.docModalIndex + direction + gallery.length) % gallery.length;
    openDocModal(nextIndex);
  }

  function renderFavoritesDrawer() {
    el.favoritesList.innerHTML = "";
    const savedThemes = state.favorites
      .map(function (slug) {
        return data.THEMES.find(function (t) {
          return t.slug === slug;
        });
      })
      .filter(Boolean);

    if (savedThemes.length === 0) {
      const empty = document.createElement("div");
      empty.className = "drawer-empty";
      empty.innerHTML =
        "<p>Belum ada tema yang disimpan.</p><p>Klik ikon <strong>♡</strong> pada kartu tema mana saja untuk mengumpulkan kandidat pilihan Anda.</p>";
      el.favoritesList.appendChild(empty);
      el.drawerFooter.hidden = true;
      return;
    }

    el.drawerFooter.hidden = false;
    savedThemes.forEach(function (theme) {
      const row = document.createElement("div");
      row.className = "fav-item";

      const img = document.createElement("img");
      img.src = theme.imageUrl;
      img.alt = theme.name;

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.className = "fav-item-title";
      title.textContent = theme.name;

      const meta = document.createElement("div");
      meta.className = "fav-item-meta";
      meta.textContent = theme.friendlyCategory;

      const demoLink = document.createElement("a");
      demoLink.className = "fav-item-link";
      demoLink.href = theme.demoUrl;
      demoLink.target = "_blank";
      demoLink.rel = "noopener noreferrer";
      demoLink.textContent = "Buka Demo ↗";

      info.appendChild(title);
      info.appendChild(meta);
      info.appendChild(demoLink);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove-fav";
      removeBtn.setAttribute("aria-label", "Hapus " + theme.name + " dari favorit");
      removeBtn.textContent = "✕";
      removeBtn.addEventListener("click", function () {
        toggleFavorite(theme.slug);
      });

      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(removeBtn);
      el.favoritesList.appendChild(row);
    });

    const summaryLines = savedThemes.map(function (t, i) {
      return i + 1 + ". " + t.name + " (" + t.demoUrl + ")";
    });
    const waMessage =
      "Halo *" +
      data.BRAND.name +
      "*, saya tertarik berkonsultasi mengenai tema favorit berikut:\n\n" +
      summaryLines.join("\n");
    el.drawerWaLink.href = data.buildGeneralWaUrl(waMessage);
  }

  function openFavoritesDrawer() {
    renderFavoritesDrawer();
    el.favoritesDrawer.hidden = false;
    el.headerFavBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    el.drawerCloseBtn.focus();
  }

  function closeFavoritesDrawer() {
    el.favoritesDrawer.hidden = true;
    el.headerFavBtn.setAttribute("aria-expanded", "false");
    if (el.previewModal.hidden && (!el.docModal || el.docModal.hidden)) {
      document.body.style.overflow = "";
    }
  }

  function renderDocsGallery() {
    if (!el.docsGalleryGrid) return;
    renderDocsFilterPills();
    const gallery = getFilteredDocsArticles();
    el.docsGalleryGrid.innerHTML = "";

    const standardIndices = [];
    gallery.forEach(function (docItem, idx) {
      if (!docItem.isWide && gallery.length > 1) {
        standardIndices.push(idx);
      }
    });

    const stdCount = standardIndices.length;
    const rem3 = stdCount % 3;
    const span3Set = new Set();
    const spanFullSet = new Set();

    if (rem3 === 2 && stdCount >= 2) {
      span3Set.add(standardIndices[stdCount - 1]);
      span3Set.add(standardIndices[stdCount - 2]);
    } else if (rem3 === 1 && stdCount >= 1) {
      spanFullSet.add(standardIndices[stdCount - 1]);
    }

    gallery.forEach(function (docItem, docIdx) {
      const isHorizontalSpotlight =
        Boolean(docItem.isWide) || gallery.length === 1 || spanFullSet.has(docIdx);
      const isSpan3 = !isHorizontalSpotlight && span3Set.has(docIdx);

      const card = document.createElement("article");
      card.className =
        "doc-card" +
        (isHorizontalSpotlight ? " is-wide" : "") +
        (isSpan3 ? " is-span-3" : "");

      const photoBtn = document.createElement("button");
      photoBtn.type = "button";
      photoBtn.className = "doc-photo-btn";
      photoBtn.setAttribute("aria-label", "Baca artikel dan perbesar foto " + docItem.title);
      photoBtn.addEventListener("click", function () {
        openDocModal(docIdx);
      });

      const img = document.createElement("img");
      attachPublicImgFallback(img, docItem.imageUrl);
      img.alt = docItem.title;
      img.loading = "lazy";

      const badge = document.createElement("span");
      badge.className = "doc-badge";
      badge.textContent = docItem.category;

      const zoomPill = document.createElement("span");
      zoomPill.className = "doc-zoom-pill";
      zoomPill.textContent = isHorizontalSpotlight ? "Sorotan Utama" : "Perbesar Foto";

      photoBtn.appendChild(img);
      photoBtn.appendChild(badge);
      photoBtn.appendChild(zoomPill);

      const body = document.createElement("div");
      body.className = "doc-body";

      const textWrap = document.createElement("div");
      textWrap.className = "doc-text-wrap";

      const paraCount = Array.isArray(docItem.article) ? docItem.article.length : 1;
      const eyebrow = document.createElement("span");
      eyebrow.className = "doc-eyebrow";
      eyebrow.textContent =
        (docItem.readTime || "Studi Produksi") + " • " + paraCount + " Paragraf";

      const h4 = document.createElement("h4");
      h4.textContent = docItem.title;

      const p = document.createElement("p");
      p.textContent = docItem.desc;

      textWrap.appendChild(eyebrow);
      textWrap.appendChild(h4);
      textWrap.appendChild(p);

      if (docItem.specs && docItem.specs.length) {
        const specsRow = document.createElement("div");
        specsRow.className = "doc-specs-row";
        docItem.specs.slice(0, 3).forEach(function (spec) {
          const chip = document.createElement("span");
          chip.className = "printing-chip";
          chip.textContent = spec;
          specsRow.appendChild(chip);
        });
        textWrap.appendChild(specsRow);
      }

      const footerRow = document.createElement("div");
      footerRow.className = "doc-card-footer";

      const readBtn = document.createElement("button");
      readBtn.type = "button";
      readBtn.className = "btn-doc-article";
      readBtn.textContent = "Baca Artikel →";
      readBtn.addEventListener("click", function () {
        openDocModal(docIdx);
      });

      const link = document.createElement("a");
      link.className = "service-link";
      link.href = docItem.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = docItem.ctaLabel + (docItem.ctaLabel.includes("↗") ? "" : " →");

      footerRow.appendChild(readBtn);
      footerRow.appendChild(link);

      body.appendChild(textWrap);
      body.appendChild(footerRow);

      card.appendChild(photoBtn);
      card.appendChild(body);
      el.docsGalleryGrid.appendChild(card);
    });
  }

  async function hydrateDynamicArticles() {
    try {
      const previewRaw = window.localStorage.getItem(ARTICLES_PREVIEW_KEY);
      if (previewRaw) {
        const preview = JSON.parse(previewRaw);
        if (
          preview &&
          Array.isArray(preview.articles) &&
          Number(preview.ts) &&
          Date.now() - Number(preview.ts) < 120000
        ) {
          state.githubRawBase = String(preview.githubRawBase || "");
          state.articles = preview.articles;
          renderDocsGallery();
          return;
        }
      }
    } catch (_err) {
      // Ignore invalid preview cache
    }

    if (
      typeof fetch === "function" &&
      window.location &&
      window.location.protocol &&
      window.location.protocol.startsWith("http")
    ) {
      try {
        const res = await fetch("api/articles", { cache: "no-store" });
        if (res.ok) {
          const payload = await res.json();
          if (Array.isArray(payload.articles)) {
            state.articles = payload.articles;
            renderDocsGallery();
            return;
          }
        }
      } catch (_err) {
        // Fallback to static JSON below (e.g., GitHub Pages)
      }

      try {
        const staticRes = await fetch("data/articles.json", { cache: "no-store" });
        if (staticRes.ok) {
          const staticArticles = await staticRes.json();
          if (Array.isArray(staticArticles)) {
            state.articles = staticArticles;
            renderDocsGallery();
            return;
          }
        }
      } catch (_err) {
        // Fallback to localStorage / embedded catalog below
      }
    }

    try {
      const cached = window.localStorage.getItem(ARTICLES_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          state.articles = parsed;
          renderDocsGallery();
        }
      }
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function renderStaticSections() {
    if (el.pricingGrid && data.PACKAGES) {
      el.pricingGrid.innerHTML = "";
      data.PACKAGES.forEach(function (pkg) {
        const card = document.createElement("article");
        card.className = "pricing-card" + (pkg.featured ? " is-featured" : "");

        const top = document.createElement("div");
        top.className = "pricing-top";

        const badges = document.createElement("div");
        badges.className = "pricing-badges";

        const badge = document.createElement("span");
        badge.className = "pricing-badge";
        badge.textContent = pkg.badge;

        const sla = document.createElement("span");
        sla.className = "pricing-sla";
        sla.textContent = pkg.turnaround;

        badges.appendChild(badge);
        badges.appendChild(sla);

        const h3 = document.createElement("h3");
        h3.textContent = pkg.title;

        const amount = document.createElement("div");
        amount.className = "pricing-amount";
        amount.textContent = pkg.price;

        const desc = document.createElement("p");
        desc.className = "pricing-desc";
        desc.textContent = pkg.desc;

        const list = document.createElement("ul");
        list.className = "pricing-highlights";
        pkg.highlights.forEach(function (itemText) {
          const li = document.createElement("li");
          li.textContent = "✓ " + itemText;
          list.appendChild(li);
        });

        top.appendChild(badges);
        top.appendChild(h3);
        top.appendChild(amount);
        top.appendChild(desc);
        top.appendChild(list);

        const actions = document.createElement("div");
        actions.className = "pricing-actions";

        const primary = document.createElement("a");
        primary.className = "btn-pricing-primary";
        primary.href = pkg.ctaHref;
        if (pkg.ctaHref.startsWith("http")) {
          primary.target = "_blank";
          primary.rel = "noopener noreferrer";
        }
        primary.textContent = pkg.ctaLabel;

        actions.appendChild(primary);

        if (pkg.secondaryLabel && pkg.secondaryHref) {
          const secondary = document.createElement("a");
          secondary.className = "btn-pricing-secondary";
          secondary.href = pkg.secondaryHref;
          secondary.target = "_blank";
          secondary.rel = "noopener noreferrer";
          secondary.textContent = pkg.secondaryLabel;
          actions.appendChild(secondary);
        }

        card.appendChild(top);
        card.appendChild(actions);
        el.pricingGrid.appendChild(card);
      });
    }

    el.featuresGrid.innerHTML = "";
    data.FEATURES.forEach(function (feat) {
      const card = document.createElement("article");
      card.className = "feature-card";

      const iconBox = document.createElement("div");
      iconBox.className = "feature-icon-box";
      iconBox.innerHTML =
        '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        (FEATURE_ICONS[feat.icon] || FEATURE_ICONS.heart) +
        "</svg>";

      const h3 = document.createElement("h3");
      h3.textContent = feat.title;

      const p = document.createElement("p");
      p.textContent = feat.desc;

      card.appendChild(iconBox);
      card.appendChild(h3);
      card.appendChild(p);
      el.featuresGrid.appendChild(card);
    });

    if (el.printingGrid && data.PRINTING_SERVICES) {
      el.printingGrid.innerHTML = "";
      data.PRINTING_SERVICES.forEach(function (prt) {
        const card = document.createElement("article");
        card.className = "printing-card";

        const top = document.createElement("div");
        const tag = document.createElement("span");
        tag.className = "printing-tag";
        tag.textContent = prt.tag;

        const h3 = document.createElement("h3");
        h3.textContent = prt.title;

        const p = document.createElement("p");
        p.textContent = prt.desc;

        const chips = document.createElement("div");
        chips.className = "printing-chips";
        prt.items.forEach(function (label) {
          const chip = document.createElement("span");
          chip.className = "printing-chip";
          chip.textContent = label;
          chips.appendChild(chip);
        });

        top.appendChild(tag);
        top.appendChild(h3);
        top.appendChild(p);
        top.appendChild(chips);

        const link = document.createElement("a");
        link.className = "service-link";
        link.href = prt.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = prt.ctaLabel + " →";

        card.appendChild(top);
        card.appendChild(link);
        el.printingGrid.appendChild(card);
      });
    }

    renderDocsGallery();

    el.servicesGrid.innerHTML = "";
    data.EXTRA_SERVICES.forEach(function (srv) {
      const card = document.createElement("article");
      card.className = "service-card";

      const top = document.createElement("div");
      const h3 = document.createElement("h3");
      h3.textContent = srv.title;
      const p = document.createElement("p");
      p.textContent = srv.desc;
      top.appendChild(h3);
      top.appendChild(p);

      const link = document.createElement("a");
      link.className = "service-link";
      link.href = srv.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = srv.ctaLabel + " →";

      card.appendChild(top);
      card.appendChild(link);
      el.servicesGrid.appendChild(card);
    });

    el.stepsGrid.innerHTML = "";
    data.ORDER_STEPS.forEach(function (step) {
      const card = document.createElement("article");
      card.className = "step-card";

      const num = document.createElement("span");
      num.className = "step-number";
      num.textContent = step.step;

      const h3 = document.createElement("h3");
      h3.textContent = step.title;

      const p = document.createElement("p");
      p.textContent = step.desc;

      card.appendChild(num);
      card.appendChild(h3);
      card.appendChild(p);
      el.stepsGrid.appendChild(card);
    });

    el.faqList.innerHTML = "";
    data.FAQS.forEach(function (faq, idx) {
      const item = document.createElement("div");
      item.className = "faq-item" + (idx === 0 ? " is-open" : "");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "faq-trigger";
      btn.setAttribute("aria-expanded", idx === 0 ? "true" : "false");

      const qSpan = document.createElement("span");
      qSpan.textContent = faq.q;

      const chev = document.createElement("span");
      chev.className = "faq-chevron";
      chev.setAttribute("aria-hidden", "true");
      chev.textContent = "⌄";

      btn.appendChild(qSpan);
      btn.appendChild(chev);

      const answer = document.createElement("div");
      answer.className = "faq-answer";
      answer.hidden = idx !== 0;
      answer.textContent = faq.a;

      btn.addEventListener("click", function () {
        const isOpen = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        answer.hidden = !isOpen;
      });

      item.appendChild(btn);
      item.appendChild(answer);
      el.faqList.appendChild(item);
    });
  }

  function bindEvents() {
    el.searchInput.addEventListener("input", function (e) {
      state.query = e.target.value;
      state.visibleLimit = PAGE_SIZE;
      el.searchClearBtn.hidden = !state.query;
      syncUrlParams();
      renderCatalog();
    });

    el.searchClearBtn.addEventListener("click", function () {
      state.query = "";
      el.searchInput.value = "";
      el.searchClearBtn.hidden = true;
      state.visibleLimit = PAGE_SIZE;
      syncUrlParams();
      renderCatalog();
      el.searchInput.focus();
    });

    el.categoryTrigger.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleDropdown(el.categoryDropdown, el.categoryTrigger, el.categoryMenu);
    });

    el.categoryMenu.addEventListener("click", function (e) {
      const opt = e.target && e.target.closest ? e.target.closest(".dropdown-option") : e.target;
      if (!opt || !opt.hasAttribute("data-value")) return;
      state.category = opt.getAttribute("data-value") || "";
      if (state.category) {
        state.collection = "all";
      }
      state.visibleLimit = PAGE_SIZE;
      syncDropdownSelection(el.categoryMenu, el.categoryLabel, state.category);
      closeAllDropdowns();
      syncUrlParams();
      renderCollectionPills();
      renderCatalog();
    });

    el.sortTrigger.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleDropdown(el.sortDropdown, el.sortTrigger, el.sortMenu);
    });

    el.sortMenu.addEventListener("click", function (e) {
      const opt = e.target && e.target.closest ? e.target.closest(".dropdown-option") : e.target;
      if (!opt || !opt.hasAttribute("data-value")) return;
      state.sort = opt.getAttribute("data-value") || "default";
      syncDropdownSelection(el.sortMenu, el.sortLabel, state.sort);
      closeAllDropdowns();
      renderCatalog();
    });

    document.addEventListener("click", function (e) {
      if (
        el.categoryDropdown &&
        !el.categoryDropdown.contains(e.target) &&
        el.sortDropdown &&
        !el.sortDropdown.contains(e.target)
      ) {
        closeAllDropdowns();
      }
    });

    el.resetFilterBtn.addEventListener("click", resetAllFilters);
    el.emptyResetBtn.addEventListener("click", resetAllFilters);

    el.loadMoreBtn.addEventListener("click", function () {
      state.visibleLimit += PAGE_SIZE;
      renderCatalog();
    });

    el.showAllBtn.addEventListener("click", function () {
      state.visibleLimit = data.THEMES.length;
      renderCatalog();
    });

    document.querySelectorAll("[data-preview-slug]").forEach(function (node) {
      const slug = node.getAttribute("data-preview-slug");
      node.addEventListener("click", function () {
        openPreviewModal(slug);
      });
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPreviewModal(slug);
        }
      });
    });

    document.querySelectorAll("[data-tier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.modalTier = btn.getAttribute("data-tier") || "reguler";
        syncModalTierButtons();
        if (state.modalSlug) {
          const currentTheme = data.THEMES.find(function (t) {
            return t.slug === state.modalSlug;
          });
          syncModalOrderLink(currentTheme);
        }
      });
    });

    el.modalCloseBtn.addEventListener("click", closePreviewModal);
    el.modalPrevBtn.addEventListener("click", function () {
      navigateModal(-1);
    });
    el.modalNextBtn.addEventListener("click", function () {
      navigateModal(1);
    });
    el.modalFavBtn.addEventListener("click", function () {
      if (state.modalSlug) toggleFavorite(state.modalSlug);
    });
    el.modalCopyBtn.addEventListener("click", function () {
      if (el.modalDemoLink.href) {
        copyText(el.modalDemoLink.href, "Link demo berhasil disalin");
      }
    });
    el.previewModal.addEventListener("click", function (e) {
      if (e.target === el.previewModal) closePreviewModal();
    });

    el.headerFavBtn.addEventListener("click", openFavoritesDrawer);
    el.mobileDockFavBtn.addEventListener("click", openFavoritesDrawer);
    el.drawerCloseBtn.addEventListener("click", closeFavoritesDrawer);
    el.favoritesDrawer.addEventListener("click", function (e) {
      if (e.target === el.favoritesDrawer) closeFavoritesDrawer();
    });
    el.drawerCopyListBtn.addEventListener("click", function () {
      const names = state.favorites
        .map(function (slug) {
          const found = data.THEMES.find(function (t) {
            return t.slug === slug;
          });
          return found ? found.name + " (" + found.demoUrl + ")" : null;
        })
        .filter(Boolean);
      if (names.length) {
        copyText("Tema Favorit PHONO PRINT TEGAL:\n" + names.join("\n"), "Daftar favorit disalin");
      }
    });
    el.drawerClearBtn.addEventListener("click", function () {
      state.favorites = [];
      saveFavorites();
      updateFavoriteCounters();
      renderFavoritesDrawer();
      renderCatalog();
      showToast("Daftar favorit dikosongkan");
    });

    if (el.docModalCloseBtn && el.docModal) {
      el.docModalCloseBtn.addEventListener("click", closeDocModal);
      if (el.docModalPrevBtn) {
        el.docModalPrevBtn.addEventListener("click", function () {
          navigateDocModal(-1);
        });
      }
      if (el.docModalNextBtn) {
        el.docModalNextBtn.addEventListener("click", function () {
          navigateDocModal(1);
        });
      }
      el.docModal.addEventListener("click", function (e) {
        if (e.target === el.docModal) closeDocModal();
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeAllDropdowns();
        if (!el.previewModal.hidden) closePreviewModal();
        if (!el.favoritesDrawer.hidden) closeFavoritesDrawer();
        if (el.docModal && !el.docModal.hidden) closeDocModal();
      } else if (!el.previewModal.hidden) {
        if (e.key === "ArrowLeft") navigateModal(-1);
        if (e.key === "ArrowRight") navigateModal(1);
      } else if (el.docModal && !el.docModal.hidden) {
        if (e.key === "ArrowLeft") navigateDocModal(-1);
        if (e.key === "ArrowRight") navigateDocModal(1);
      }
    });

    if (typeof window.BroadcastChannel === "function") {
      try {
        const ch = new window.BroadcastChannel("phono_articles_sync");
        ch.addEventListener("message", function (ev) {
          if (ev.data && Array.isArray(ev.data.articles)) {
            state.articles = ev.data.articles;
            renderDocsGallery();
          }
        });
      } catch (_err) {
        // Ignore BroadcastChannel unavailability
      }
    }

    if (typeof window.addEventListener === "function") {
      window.addEventListener("storage", function (ev) {
        if (ev.key === ARTICLES_STORAGE_KEY && ev.newValue) {
          try {
            const parsed = JSON.parse(ev.newValue);
            if (Array.isArray(parsed)) {
              state.articles = parsed;
              renderDocsGallery();
            }
          } catch (_err) {
            // Ignore JSON errors
          }
        }
      });
    }

    if (typeof IntersectionObserver === "function") {
      const navSectionIds = ["katalog", "harga", "percetakan"];
      const navLinks = Array.from(document.querySelectorAll(".desktop-nav .nav-link[href^='#']"));
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            const activeHref = "#" + entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle("is-active", link.getAttribute("href") === activeHref);
            });
          });
        },
        { rootMargin: "-35% 0px -55% 0px", threshold: 0.01 }
      );
      navSectionIds.forEach(function (secId) {
        const secEl = document.getElementById(secId);
        if (secEl) observer.observe(secEl);
      });
    }

    if (el.copyAddressBtn) {
      el.copyAddressBtn.addEventListener("click", function () {
        copyText(data.BRAND.address, "Alamat gerai berhasil disalin");
      });
    }

    if (el.backToTopBtn) {
      el.backToTopBtn.addEventListener("click", function () {
        if (typeof window.scrollTo === "function") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      if (typeof window.addEventListener === "function") {
        window.addEventListener(
          "scroll",
          function () {
            el.backToTopBtn.hidden = (window.scrollY || 0) < 520;
          },
          { passive: true }
        );
      }
    }
  }

  hydrateStateFromUrl();
  renderCategoryDropdown();
  syncDropdownSelection(el.sortMenu, el.sortLabel, state.sort);
  renderCollectionPills();
  updateFavoriteCounters();
  renderStaticSections();
  renderCatalog();
  bindEvents();
  hydrateDynamicArticles();
})();
