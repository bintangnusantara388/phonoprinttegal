(function () {
  "use strict";

  const STORAGE_KEY = "phono_admin_articles_v1";
  const SYNC_EVENT_KEY = "phono_articles_sync_ts";
  const DEFAULT_DATA =
    (window.PHONO_CATALOG && window.PHONO_CATALOG.DOCUMENTATION_GALLERY) || [];

  const syncChannel =
    typeof window.BroadcastChannel === "function"
      ? new window.BroadcastChannel("phono_articles_sync")
      : null;

  const state = {
    articles: [],
    photoLibrary: [],
    authenticated: false,
    initialized: false,
    username: null,
    search: "",
    categoryFilter: "all",
    statusFilter: "all",
    dirty: false,
  };

  const el = {
    storageStatusText: document.getElementById("storageStatusText"),
    adminHeaderControls: document.getElementById("adminHeaderControls"),
    adminUserBadge: document.getElementById("adminUserBadge"),
    changePassBtn: document.getElementById("changePassBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    authGateSection: document.getElementById("authGateSection"),
    authLoadingCard: document.getElementById("authLoadingCard"),
    offlineAuthNotice: document.getElementById("offlineAuthNotice"),
    setupCard: document.getElementById("setupCard"),
    setupForm: document.getElementById("setupForm"),
    setupUsername: document.getElementById("setupUsername"),
    setupPassword: document.getElementById("setupPassword"),
    setupPasswordConfirm: document.getElementById("setupPasswordConfirm"),
    setupError: document.getElementById("setupError"),
    loginCard: document.getElementById("loginCard"),
    loginForm: document.getElementById("loginForm"),
    loginUsername: document.getElementById("loginUsername"),
    loginPassword: document.getElementById("loginPassword"),
    loginError: document.getElementById("loginError"),
    adminWorkspaceWrap: document.getElementById("adminWorkspaceWrap"),
    statTotal: document.getElementById("statTotal"),
    statPublished: document.getElementById("statPublished"),
    statDraft: document.getElementById("statDraft"),
    editorHeading: document.getElementById("editorHeading"),
    resetFormBtn: document.getElementById("resetFormBtn"),
    articleForm: document.getElementById("articleForm"),
    editingId: document.getElementById("editingId"),
    uploadDropzone: document.getElementById("uploadDropzone"),
    photoFileInput: document.getElementById("photoFileInput"),
    uploadPreviewWrap: document.getElementById("uploadPreviewWrap"),
    uploadPreviewImg: document.getElementById("uploadPreviewImg"),
    uploadPlaceholder: document.getElementById("uploadPlaceholder"),
    pickFileBtn: document.getElementById("pickFileBtn"),
    changePhotoBtn: document.getElementById("changePhotoBtn"),
    imageUrlInput: document.getElementById("imageUrlInput"),
    photoLibraryGrid: document.getElementById("photoLibraryGrid"),
    categoryPreset: document.getElementById("categoryPreset"),
    customCategoryInput: document.getElementById("customCategoryInput"),
    readTimeInput: document.getElementById("readTimeInput"),
    titleInput: document.getElementById("titleInput"),
    descInput: document.getElementById("descInput"),
    specsInput: document.getElementById("specsInput"),
    articleInput: document.getElementById("articleInput"),
    paragraphCounter: document.getElementById("paragraphCounter"),
    insertParagraphTemplateBtn: document.getElementById("insertParagraphTemplateBtn"),
    ctaLabelInput: document.getElementById("ctaLabelInput"),
    hrefInput: document.getElementById("hrefInput"),
    statusSelect: document.getElementById("statusSelect"),
    positionGroup: document.getElementById("positionGroup"),
    positionSelect: document.getElementById("positionSelect"),
    isWideInput: document.getElementById("isWideInput"),
    submitArticleBtn: document.getElementById("submitArticleBtn"),
    previewDraftBtn: document.getElementById("previewDraftBtn"),
    adminSearchInput: document.getElementById("adminSearchInput"),
    adminCategoryFilter: document.getElementById("adminCategoryFilter"),
    adminStatusFilter: document.getElementById("adminStatusFilter"),
    listResultCount: document.getElementById("listResultCount"),
    adminArticlesList: document.getElementById("adminArticlesList"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    adminPreviewModal: document.getElementById("adminPreviewModal"),
    prevCategory: document.getElementById("prevCategory"),
    prevTitle: document.getElementById("prevTitle"),
    prevImage: document.getElementById("prevImage"),
    prevSpecs: document.getElementById("prevSpecs"),
    prevParagraphs: document.getElementById("prevParagraphs"),
    prevCtaLabel: document.getElementById("prevCtaLabel"),
    prevCloseBtn: document.getElementById("prevCloseBtn"),
    changePassModal: document.getElementById("changePassModal"),
    changePassForm: document.getElementById("changePassForm"),
    changePassCloseBtn: document.getElementById("changePassCloseBtn"),
    changePassError: document.getElementById("changePassError"),
    currentPasswordInput: document.getElementById("currentPasswordInput"),
    newUsernameInput: document.getElementById("newUsernameInput"),
    newPasswordInput: document.getElementById("newPasswordInput"),
    confirmNewPasswordInput: document.getElementById("confirmNewPasswordInput"),
    soundAdminForm: document.getElementById("soundAdminForm"),
    soundModeSelect: document.getElementById("soundModeSelect"),
    soundVolumeInput: document.getElementById("soundVolumeInput"),
    soundVolumeLabel: document.getElementById("soundVolumeLabel"),
    soundCustomUrlInput: document.getElementById("soundCustomUrlInput"),
    soundAudioFileInput: document.getElementById("soundAudioFileInput"),
    soundSfxInput: document.getElementById("soundSfxInput"),
    soundPreviewBtn: document.getElementById("soundPreviewBtn"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;

  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.toast.hidden = true;
    }, 2600);
  }

  function showAuthAlert(boxEl, msg) {
    if (!boxEl) return;
    if (!msg) {
      boxEl.hidden = true;
      boxEl.textContent = "";
      return;
    }
    boxEl.textContent = msg;
    boxEl.hidden = false;
  }

  function saveLocalCache(articles) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
      window.localStorage.setItem(SYNC_EVENT_KEY, String(Date.now()));
    } catch (_err) {
      // Ignore storage quota issues
    }
    if (syncChannel) {
      syncChannel.postMessage({ type: "articles-updated", articles: articles });
    }
  }

  function cloneDefaults() {
    return DEFAULT_DATA.map(function (item) {
      return Object.assign({ status: "published" }, item);
    });
  }

  function formatDateLabel(iso) {
    if (!iso) return "";
    try {
      const date = new Date(iso);
      return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (_err) {
      return "";
    }
  }

  function applyAuthUi(isLoading) {
    const isHttp =
      window.location &&
      window.location.protocol &&
      window.location.protocol.startsWith("http");

    if (isLoading) {
      el.authGateSection.hidden = false;
      el.authLoadingCard.hidden = false;
      el.offlineAuthNotice.hidden = true;
      el.setupCard.hidden = true;
      el.loginCard.hidden = true;
      el.adminWorkspaceWrap.hidden = true;
      el.adminHeaderControls.hidden = true;
      return;
    }

    el.authLoadingCard.hidden = true;

    if (!isHttp) {
      el.authGateSection.hidden = false;
      el.offlineAuthNotice.hidden = false;
      el.setupCard.hidden = true;
      el.loginCard.hidden = true;
      el.adminWorkspaceWrap.hidden = true;
      el.adminHeaderControls.hidden = true;
      el.storageStatusText.textContent = "Server lokal tidak aktif";
      return;
    }

    el.offlineAuthNotice.hidden = true;

    if (state.authenticated) {
      el.authGateSection.hidden = true;
      el.setupCard.hidden = true;
      el.loginCard.hidden = true;
      el.adminWorkspaceWrap.hidden = false;
      el.adminHeaderControls.hidden = false;
      el.adminUserBadge.textContent = "Masuk: " + (state.username || "admin");
      el.storageStatusText.textContent = "Sesi Admin Aktif • Simpan Permanen";
      return;
    }

    el.adminWorkspaceWrap.hidden = true;
    el.adminHeaderControls.hidden = true;
    el.authGateSection.hidden = false;

    if (!state.initialized) {
      el.setupCard.hidden = false;
      el.loginCard.hidden = true;
      el.storageStatusText.textContent = "Pengaturan Akun Admin Pertama";
    } else {
      el.setupCard.hidden = true;
      el.loginCard.hidden = false;
      el.storageStatusText.textContent = "Login Diperlukan";
    }
  }

  function handleUnauthorizedSession(message) {
    state.authenticated = false;
    state.username = null;
    state.initialized = true;
    state.dirty = false;
    applyAuthUi(false);
    showAuthAlert(el.loginError, message || "Sesi admin berakhir. Silakan login ulang.");
  }

  async function apiFetch(url, options) {
    const res = await fetch(url, options);
    const data = await res.json().catch(function () {
      return {};
    });
    if (res.status === 401 && !url.includes("/api/auth/")) {
      handleUnauthorizedSession(data.error);
      throw new Error(data.error || "Sesi admin berakhir.");
    }
    return { res: res, data: data };
  }

  async function checkAuthStatus() {
    if (!window.location.protocol.startsWith("http")) {
      applyAuthUi(false);
      return;
    }
    applyAuthUi(true);
    try {
      const result = await apiFetch("/api/auth/status", { cache: "no-store" });
      if (result.res.ok) {
        state.initialized = Boolean(result.data.initialized);
        state.authenticated = Boolean(result.data.authenticated);
        state.username = result.data.username || null;
        applyAuthUi(false);
        if (state.authenticated) {
          await Promise.all([loadArticles(), loadPhotoLibrary(), loadSoundSettings()]);
        }
        return;
      }
      if (result.res.status === 404) {
        el.authLoadingCard.hidden = true;
        el.authGateSection.hidden = false;
        el.offlineAuthNotice.hidden = false;
        el.setupCard.hidden = true;
        el.loginCard.hidden = true;
        el.adminWorkspaceWrap.hidden = true;
        el.adminHeaderControls.hidden = true;
        el.storageStatusText.textContent = "Hosting statis (server Node tidak aktif)";
        return;
      }
    } catch (_err) {
      // Handled below
    }
    state.authenticated = false;
    state.initialized = true;
    applyAuthUi(false);
    showAuthAlert(el.loginError, "Tidak dapat menghubungi server admin.");
  }

  async function loadSoundSettings() {
    if (!el.soundAdminForm) return;
    try {
      const result = await apiFetch("/api/sound-settings", { cache: "no-store" });
      if (result.res.ok && result.data.settings) {
        const s = result.data.settings;
        el.soundModeSelect.value = s.mode || "classic";
        const pct = Math.round((Number(s.volume) || 0.45) * 100);
        el.soundVolumeInput.value = String(pct);
        el.soundVolumeLabel.textContent = pct + "%";
        el.soundCustomUrlInput.value = s.customAudioUrl || "";
        el.soundCustomUrlInput.dataset.audioUrl = s.customAudioUrl || "";
        el.soundCustomUrlInput.dataset.audioTitle = s.customAudioTitle || "";
        el.soundSfxInput.checked = s.sfxEnabled !== false;
      }
    } catch (_err) {
      // Keep defaults
    }
  }

  async function loadPhotoLibrary() {
    try {
      const result = await apiFetch("/api/uploads", { cache: "no-store" });
      if (result.res.ok) {
        const uploads = Array.isArray(result.data.uploads) ? result.data.uploads : [];
        const docs = Array.isArray(result.data.docs) ? result.data.docs : [];
        state.photoLibrary = uploads.concat(docs);
        renderPhotoLibrary();
        return;
      }
    } catch (_err) {
      // Fallback to default docs
    }
    state.photoLibrary = [
      "assets/docs/studio-toko.jpg",
      "assets/docs/undangan-cetak.jpg",
      "assets/docs/lanyard-idcard.jpg",
      "assets/docs/souvenir-ganci.jpg",
      "assets/docs/kipas-promosi.jpg",
    ];
    renderPhotoLibrary();
  }

  function renderPhotoLibrary() {
    if (!el.photoLibraryGrid) return;
    const current = el.imageUrlInput.value.trim();
    el.photoLibraryGrid.innerHTML = "";
    state.photoLibrary.forEach(function (url) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-lib-thumb" + (current === url ? " is-selected" : "");
      btn.title = url;
      btn.setAttribute("aria-label", "Pilih foto " + url);

      const img = document.createElement("img");
      img.src = url;
      img.alt = "Pilihan foto galeri";
      img.loading = "lazy";
      btn.appendChild(img);

      btn.addEventListener("click", function () {
        el.imageUrlInput.value = url;
        updatePhotoPreview(url);
        state.dirty = true;
      });
      el.photoLibraryGrid.appendChild(btn);
    });
  }

  async function loadArticles() {
    const result = await apiFetch("/api/articles", { cache: "no-store" });
    if (result.res.ok && Array.isArray(result.data.articles)) {
      state.articles = result.data.articles;
    } else {
      state.articles = cloneDefaults();
    }
    saveLocalCache(state.articles);
    renderStats();
    renderCategoryFilterOptions();
    renderArticlesList();
  }

  function renderCategoryFilterOptions() {
    if (!el.adminCategoryFilter) return;
    const current = el.adminCategoryFilter.value || "all";
    const categories = [];
    state.articles.forEach(function (a) {
      if (a.category && categories.indexOf(a.category) === -1) {
        categories.push(a.category);
      }
    });
    el.adminCategoryFilter.innerHTML = '<option value="all">Semua Kategori</option>';
    categories.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      el.adminCategoryFilter.appendChild(opt);
    });
    el.adminCategoryFilter.value =
      categories.indexOf(current) !== -1 ? current : "all";
    state.categoryFilter = el.adminCategoryFilter.value;
  }

  function updatePhotoPreview(url) {
    const clean = String(url || "").trim();
    if (clean) {
      el.uploadPreviewImg.src = clean;
      el.uploadPreviewWrap.hidden = false;
      el.uploadPlaceholder.hidden = true;
    } else {
      el.uploadPreviewWrap.hidden = true;
      el.uploadPlaceholder.hidden = false;
    }
    renderPhotoLibrary();
  }

  function parseParagraphs(text) {
    return String(text || "")
      .split(/\n\s*\n/)
      .map(function (p) {
        return p.trim();
      })
      .filter(Boolean);
  }

  function parseSpecs(text) {
    return String(text || "")
      .split(",")
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
  }

  function updateParagraphCounter() {
    const count = parseParagraphs(el.articleInput.value).length;
    el.paragraphCounter.textContent = count + " paragraf terdeteksi";
  }

  function getCategoryValue() {
    if (el.categoryPreset.value === "__custom__") {
      return el.customCategoryInput.value.trim() || "Dokumentasi Produksi";
    }
    return el.categoryPreset.value;
  }

  function setCategoryValue(cat) {
    const options = Array.from(el.categoryPreset.options).map(function (o) {
      return o.value;
    });
    if (options.indexOf(cat) !== -1 && cat !== "__custom__") {
      el.categoryPreset.value = cat;
      el.customCategoryInput.hidden = true;
      el.customCategoryInput.value = "";
    } else {
      el.categoryPreset.value = "__custom__";
      el.customCategoryInput.hidden = false;
      el.customCategoryInput.value = cat || "";
    }
  }

  function collectFormPayload() {
    const title = el.titleInput.value.trim();
    const desc = el.descInput.value.trim();
    const article = parseParagraphs(el.articleInput.value);
    const specs = parseSpecs(el.specsInput.value);
    const ctaLabel = el.ctaLabelInput.value.trim() || "Konsultasi Produk Ini";
    const defaultWa =
      "https://wa.me/6285117010026?text=" +
      encodeURIComponent("Halo *PHONO PRINT TEGAL*, saya tertarik dengan layanan: " + title + ".");

    return {
      category: getCategoryValue(),
      readTime: el.readTimeInput.value,
      title: title,
      desc: desc,
      specs: specs,
      article: article.length ? article : [desc],
      imageUrl: el.imageUrlInput.value.trim() || "assets/docs/studio-toko.jpg",
      ctaLabel: ctaLabel,
      href: el.hrefInput.value.trim() || defaultWa,
      status: el.statusSelect.value === "draft" ? "draft" : "published",
      position: el.positionSelect.value,
      isWide: el.isWideInput.checked,
      updatedAt: new Date().toISOString(),
    };
  }

  function resetForm() {
    el.editingId.value = "";
    el.articleForm.reset();
    el.imageUrlInput.value = "assets/docs/studio-toko.jpg";
    updatePhotoPreview(el.imageUrlInput.value);
    setCategoryValue("Undangan Cetak Eksklusif");
    el.ctaLabelInput.value = "Konsultasi Produk Ini";
    el.editorHeading.textContent = "Upload Artikel Baru";
    el.submitArticleBtn.textContent = "Simpan & Publikasikan Artikel";
    el.resetFormBtn.hidden = true;
    el.positionGroup.hidden = false;
    state.dirty = false;
    updateParagraphCounter();
  }

  function loadArticleIntoForm(item) {
    el.editingId.value = item.id;
    el.titleInput.value = item.title || "";
    el.descInput.value = item.desc || "";
    el.specsInput.value = Array.isArray(item.specs) ? item.specs.join(", ") : "";
    el.articleInput.value = Array.isArray(item.article) ? item.article.join("\n\n") : "";
    el.imageUrlInput.value = item.imageUrl || "";
    updatePhotoPreview(item.imageUrl);
    setCategoryValue(item.category || "Dokumentasi Produksi");
    el.readTimeInput.value = item.readTime || "Studi Produksi";
    el.ctaLabelInput.value = item.ctaLabel || "Konsultasi Produk Ini";
    el.hrefInput.value = item.href || "";
    el.statusSelect.value = item.status === "draft" ? "draft" : "published";
    el.isWideInput.checked = Boolean(item.isWide);

    el.editorHeading.textContent = "Edit Artikel: " + item.title;
    el.submitArticleBtn.textContent = "Simpan Perubahan";
    el.resetFormBtn.hidden = false;
    el.positionGroup.hidden = true;
    state.dirty = false;
    updateParagraphCounter();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderStats() {
    const total = state.articles.length;
    const published = state.articles.filter(function (a) {
      return a.status !== "draft";
    }).length;
    const draft = total - published;
    el.statTotal.textContent = String(total);
    el.statPublished.textContent = String(published);
    el.statDraft.textContent = String(draft);
  }

  async function persistAllArticles(nextArticles) {
    const result = await apiFetch("/api/articles", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articles: nextArticles }),
    });
    if (!result.res.ok) {
      throw new Error(result.data.error || "Gagal menyinkronkan ke server.");
    }
    state.articles = result.data.articles;
    saveLocalCache(state.articles);
    renderStats();
    renderCategoryFilterOptions();
    renderArticlesList();
  }

  function makeActionBtn(label, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-row-act";
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderArticlesList() {
    const q = state.search.trim().toLowerCase();
    const filtered = state.articles.filter(function (item) {
      const status = item.status === "draft" ? "draft" : "published";
      if (state.statusFilter !== "all" && status !== state.statusFilter) return false;
      if (state.categoryFilter !== "all" && item.category !== state.categoryFilter) return false;
      if (q) {
        const hay = (item.title + " " + item.category + " " + item.desc).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    el.listResultCount.textContent = filtered.length + " artikel";
    el.adminArticlesList.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "drawer-empty";
      empty.textContent = "Belum ada artikel yang cocok dengan filter.";
      el.adminArticlesList.appendChild(empty);
      return;
    }

    filtered.forEach(function (item) {
      const realIndex = state.articles.findIndex(function (a) {
        return a.id === item.id;
      });
      const row = document.createElement("article");
      row.className = "admin-article-row";

      const img = document.createElement("img");
      img.className = "admin-row-thumb";
      img.src = item.imageUrl || "assets/docs/studio-toko.jpg";
      img.alt = item.title;
      img.addEventListener("error", function () {
        img.src = "assets/docs/studio-toko.jpg";
      });

      const content = document.createElement("div");
      const top = document.createElement("div");
      top.className = "admin-row-top";

      const isDraft = item.status === "draft";
      const statusPill = document.createElement("span");
      statusPill.className = "status-pill " + (isDraft ? "is-draft" : "is-published");
      statusPill.textContent = isDraft ? "Draft" : "Tayang";

      const catPill = document.createElement("span");
      catPill.className = "cat-pill-mini";
      catPill.textContent = item.category;

      top.appendChild(statusPill);
      top.appendChild(catPill);

      if (item.isWide) {
        const widePill = document.createElement("span");
        widePill.className = "cat-pill-mini";
        widePill.textContent = "Lebar";
        top.appendChild(widePill);
      }

      const h3 = document.createElement("h3");
      h3.className = "admin-row-title";
      h3.textContent = item.title;

      const paraCount = Array.isArray(item.article) ? item.article.length : 1;
      const dateStr = formatDateLabel(item.updatedAt);
      const metaLine = document.createElement("div");
      metaLine.className = "admin-row-meta";
      metaLine.textContent =
        paraCount + " paragraf" + (dateStr ? " • Diperbarui " + dateStr : "");

      const desc = document.createElement("p");
      desc.className = "admin-row-desc";
      desc.textContent = item.desc;

      const actions = document.createElement("div");
      actions.className = "admin-row-actions";

      const editBtn = makeActionBtn("Edit", function () {
        loadArticleIntoForm(item);
      });

      const toggleBtn = makeActionBtn(isDraft ? "Tayangkan" : "Jadikan Draft", async function () {
        try {
          const copy = state.articles.slice();
          copy[realIndex] = Object.assign({}, item, {
            status: isDraft ? "published" : "draft",
            updatedAt: new Date().toISOString(),
          });
          await persistAllArticles(copy);
          showToast(isDraft ? "Artikel ditayangkan" : "Artikel dipindah ke Draft");
        } catch (err) {
          showToast(err.message);
        }
      });

      const dupBtn = makeActionBtn("Duplikat", async function () {
        try {
          const cloned = Object.assign({}, item, {
            id: item.id + "-copy-" + String(Date.now()).slice(-4),
            title: item.title + " (Salinan)",
            status: "draft",
            updatedAt: new Date().toISOString(),
          });
          const copy = state.articles.slice();
          copy.splice(realIndex + 1, 0, cloned);
          await persistAllArticles(copy);
          showToast("Artikel diduplikat sebagai Draft");
        } catch (err) {
          showToast(err.message);
        }
      });

      const upBtn = makeActionBtn("↑", async function () {
        if (realIndex <= 0) return;
        const copy = state.articles.slice();
        const tmp = copy[realIndex - 1];
        copy[realIndex - 1] = copy[realIndex];
        copy[realIndex] = tmp;
        await persistAllArticles(copy);
      });

      const downBtn = makeActionBtn("↓", async function () {
        if (realIndex >= state.articles.length - 1) return;
        const copy = state.articles.slice();
        const tmp = copy[realIndex + 1];
        copy[realIndex + 1] = copy[realIndex];
        copy[realIndex] = tmp;
        await persistAllArticles(copy);
      });

      const delBtn = makeActionBtn("Hapus", async function () {
        if (!window.confirm('Hapus artikel "' + item.title + '"?')) return;
        try {
          const copy = state.articles.filter(function (a) {
            return a.id !== item.id;
          });
          await persistAllArticles(copy);
          if (el.editingId.value === item.id) resetForm();
          showToast("Artikel dihapus");
        } catch (err) {
          showToast(err.message);
        }
      });
      delBtn.classList.add("is-danger");

      actions.appendChild(editBtn);
      actions.appendChild(toggleBtn);
      actions.appendChild(dupBtn);
      if (realIndex > 0) actions.appendChild(upBtn);
      if (realIndex < state.articles.length - 1) actions.appendChild(downBtn);
      actions.appendChild(delBtn);

      content.appendChild(top);
      content.appendChild(h3);
      content.appendChild(metaLine);
      content.appendChild(desc);
      content.appendChild(actions);

      row.appendChild(img);
      row.appendChild(content);
      el.adminArticlesList.appendChild(row);
    });
  }

  function compressImageIfNeeded(file) {
    return new Promise(function (resolve) {
      const reader = new FileReader();
      reader.onload = function () {
        const rawDataUrl = String(reader.result || "");
        const needsShrink = file.size > 1500000;
        if (!needsShrink || typeof Image === "undefined") {
          resolve({ filename: file.name, dataUrl: rawDataUrl });
          return;
        }
        const img = new Image();
        img.onload = function () {
          const maxDim = 1600;
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          try {
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, width, height);
            const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
            const compressed = canvas.toDataURL(outMime, 0.86);
            resolve({
              filename: file.name,
              dataUrl: compressed.length < rawDataUrl.length ? compressed : rawDataUrl,
            });
          } catch (_err) {
            resolve({ filename: file.name, dataUrl: rawDataUrl });
          }
        };
        img.onerror = function () {
          resolve({ filename: file.name, dataUrl: rawDataUrl });
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Pilih file gambar JPG, PNG, atau WebP.");
      return;
    }

    try {
      showToast("Memproses & mengunggah foto...");
      const prepared = await compressImageIfNeeded(file);
      const result = await apiFetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prepared),
      });
      if (!result.res.ok) throw new Error(result.data.error || "Gagal unggah foto.");
      el.imageUrlInput.value = result.data.imageUrl;
      state.dirty = true;
      await loadPhotoLibrary();
      updatePhotoPreview(result.data.imageUrl);
      showToast("Foto berhasil diunggah");
    } catch (err) {
      showToast(err.message || "Gagal mengunggah foto.");
    }
  }

  function openPreview() {
    const payload = collectFormPayload();
    el.prevCategory.textContent = payload.category + " • " + payload.readTime;
    el.prevTitle.textContent = payload.title || "Judul Artikel Preview";
    el.prevImage.src = payload.imageUrl;
    el.prevCtaLabel.textContent = payload.ctaLabel;

    el.prevSpecs.innerHTML = "";
    payload.specs.forEach(function (spec) {
      const span = document.createElement("span");
      span.className = "printing-chip";
      span.textContent = spec;
      el.prevSpecs.appendChild(span);
    });

    el.prevParagraphs.innerHTML = "";
    payload.article.forEach(function (text) {
      const p = document.createElement("p");
      p.textContent = text;
      el.prevParagraphs.appendChild(p);
    });

    el.adminPreviewModal.hidden = false;
  }

  function bindAuthEvents() {
    document.querySelectorAll("[data-toggle-pass]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-toggle-pass");
        const input = document.getElementById(targetId);
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "Tutup" : "Lihat";
      });
    });

    el.setupForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      showAuthAlert(el.setupError, "");
      const username = el.setupUsername.value.trim();
      const password = el.setupPassword.value;
      const confirm = el.setupPasswordConfirm.value;

      if (password !== confirm) {
        showAuthAlert(el.setupError, "Konfirmasi password tidak cocok.");
        return;
      }

      try {
        const result = await apiFetch("/api/auth/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username, password: password }),
        });
        if (!result.res.ok) {
          showAuthAlert(el.setupError, result.data.error || "Gagal membuat akun admin.");
          return;
        }
        state.initialized = true;
        state.authenticated = true;
        state.username = result.data.username;
        el.setupForm.reset();
        applyAuthUi(false);
        await Promise.all([loadArticles(), loadPhotoLibrary(), loadSoundSettings()]);
        showToast("Akun admin dibuat & berhasil login");
      } catch (_err) {
        showAuthAlert(el.setupError, "Gagal terhubung ke server.");
      }
    });

    el.loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      showAuthAlert(el.loginError, "");
      const username = el.loginUsername.value.trim();
      const password = el.loginPassword.value;

      try {
        const result = await apiFetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username, password: password }),
        });
        if (!result.res.ok) {
          showAuthAlert(el.loginError, result.data.error || "Login gagal.");
          return;
        }
        state.initialized = true;
        state.authenticated = true;
        state.username = result.data.username;
        el.loginPassword.value = "";
        applyAuthUi(false);
        await Promise.all([loadArticles(), loadPhotoLibrary(), loadSoundSettings()]);
        showToast("Login berhasil");
      } catch (_err) {
        showAuthAlert(el.loginError, "Gagal terhubung ke server.");
      }
    });

    el.logoutBtn.addEventListener("click", async function () {
      if (state.dirty && !window.confirm("Ada perubahan artikel yang belum disimpan. Tetap logout?")) {
        return;
      }
      try {
        await apiFetch("/api/auth/logout", { method: "POST" });
      } catch (_err) {
        // Proceed with local logout state cleanup
      }
      state.authenticated = false;
      state.username = null;
      resetForm();
      applyAuthUi(false);
      showAuthAlert(el.loginError, "");
      showToast("Anda telah logout");
    });

    el.changePassBtn.addEventListener("click", function () {
      showAuthAlert(el.changePassError, "");
      el.changePassForm.reset();
      el.newUsernameInput.value = state.username || "admin";
      el.changePassModal.hidden = false;
      el.currentPasswordInput.focus();
    });

    el.changePassCloseBtn.addEventListener("click", function () {
      el.changePassModal.hidden = true;
    });

    el.changePassModal.addEventListener("click", function (e) {
      if (e.target === el.changePassModal) el.changePassModal.hidden = true;
    });

    el.changePassForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      showAuthAlert(el.changePassError, "");
      const newPassword = el.newPasswordInput.value;
      if (newPassword !== el.confirmNewPasswordInput.value) {
        showAuthAlert(el.changePassError, "Konfirmasi password baru tidak cocok.");
        return;
      }

      try {
        const result = await apiFetch("/api/auth/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentPassword: el.currentPasswordInput.value,
            newUsername: el.newUsernameInput.value.trim(),
            newPassword: newPassword,
          }),
        });
        if (!result.res.ok) {
          showAuthAlert(el.changePassError, result.data.error || "Gagal memperbarui kredensial.");
          return;
        }
        state.username = result.data.username;
        el.changePassModal.hidden = true;
        applyAuthUi(false);
        showToast("Username & password diperbarui");
      } catch (err) {
        showAuthAlert(el.changePassError, err.message || "Gagal memperbarui kredensial.");
      }
    });
  }

  function bindEvents() {
    updatePhotoPreview(el.imageUrlInput.value);
    updateParagraphCounter();
    bindAuthEvents();

    el.articleForm.addEventListener("input", function () {
      state.dirty = true;
    });

    el.imageUrlInput.addEventListener("input", function () {
      updatePhotoPreview(el.imageUrlInput.value);
    });

    el.pickFileBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      el.photoFileInput.click();
    });
    el.changePhotoBtn.addEventListener("click", function () {
      el.photoFileInput.click();
    });
    el.uploadPlaceholder.addEventListener("click", function () {
      el.photoFileInput.click();
    });

    el.photoFileInput.addEventListener("change", function () {
      if (el.photoFileInput.files && el.photoFileInput.files[0]) {
        handleImageFile(el.photoFileInput.files[0]);
      }
    });

    el.uploadDropzone.addEventListener("dragover", function (e) {
      e.preventDefault();
      el.uploadDropzone.classList.add("is-dragover");
    });
    el.uploadDropzone.addEventListener("dragleave", function () {
      el.uploadDropzone.classList.remove("is-dragover");
    });
    el.uploadDropzone.addEventListener("drop", function (e) {
      e.preventDefault();
      el.uploadDropzone.classList.remove("is-dragover");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleImageFile(e.dataTransfer.files[0]);
      }
    });

    el.categoryPreset.addEventListener("change", function () {
      el.customCategoryInput.hidden = el.categoryPreset.value !== "__custom__";
      if (!el.customCategoryInput.hidden) el.customCategoryInput.focus();
    });

    document.querySelectorAll("[data-spec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const spec = btn.getAttribute("data-spec");
        const existing = parseSpecs(el.specsInput.value);
        if (existing.indexOf(spec) === -1) {
          existing.push(spec);
          el.specsInput.value = existing.join(", ");
          state.dirty = true;
        }
      });
    });

    el.articleInput.addEventListener("input", updateParagraphCounter);

    el.insertParagraphTemplateBtn.addEventListener("click", function () {
      const template =
        "Ceritakan latar belakang proyek atau kebutuhan klien (acara/UMKM/pernikahan).\n\n" +
        "Jelaskan detail material, pilihan kertas, ukuran, serta proses pengerjaan di PHONO PRINT TEGAL.\n\n" +
        "Tambahkan catatan pemesanan atau cara konsultasi cepat via WhatsApp (0851-1701-0026) maupun kunjungan ke gerai di Wangandawa, Talang.";
      el.articleInput.value = el.articleInput.value.trim()
        ? el.articleInput.value.trim() + "\n\n" + template
        : template;
      state.dirty = true;
      updateParagraphCounter();
    });

    el.resetFormBtn.addEventListener("click", resetForm);
    el.previewDraftBtn.addEventListener("click", openPreview);
    el.prevCloseBtn.addEventListener("click", function () {
      el.adminPreviewModal.hidden = true;
    });
    el.adminPreviewModal.addEventListener("click", function (e) {
      if (e.target === el.adminPreviewModal) el.adminPreviewModal.hidden = true;
    });

    el.articleForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const payload = collectFormPayload();
      const editId = el.editingId.value.trim();

      try {
        const url = editId
          ? "/api/articles/" + encodeURIComponent(editId)
          : "/api/articles";
        const result = await apiFetch(url, {
          method: editId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!result.res.ok) throw new Error(result.data.error || "Gagal menyimpan artikel.");
        state.articles = result.data.articles;
        saveLocalCache(state.articles);
        renderStats();
        renderCategoryFilterOptions();
        renderArticlesList();
        resetForm();
        showToast(editId ? "Artikel diperbarui" : "Artikel baru dipublikasikan");
      } catch (err) {
        showToast(err.message || "Gagal menyimpan artikel.");
      }
    });

    el.adminSearchInput.addEventListener("input", function (e) {
      state.search = e.target.value;
      renderArticlesList();
    });

    el.adminCategoryFilter.addEventListener("change", function (e) {
      state.categoryFilter = e.target.value;
      renderArticlesList();
    });

    el.adminStatusFilter.addEventListener("change", function (e) {
      state.statusFilter = e.target.value;
      renderArticlesList();
    });

    el.exportJsonBtn.addEventListener("click", function () {
      const blob = new Blob([JSON.stringify(state.articles, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "articles-phono-print-tegal.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("File JSON berhasil diekspor");
    });

    el.importJsonInput.addEventListener("change", function () {
      const file = el.importJsonInput.files && el.importJsonInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async function () {
        try {
          const parsed = JSON.parse(String(reader.result || "[]"));
          if (!Array.isArray(parsed)) throw new Error("Format JSON harus berupa array artikel.");
          await persistAllArticles(parsed);
          showToast("Berhasil mengimpor " + parsed.length + " artikel");
        } catch (err) {
          showToast("Import gagal: " + err.message);
        }
      };
      reader.readAsText(file);
    });

    if (el.soundVolumeInput && el.soundVolumeLabel) {
      el.soundVolumeInput.addEventListener("input", function () {
        el.soundVolumeLabel.textContent = el.soundVolumeInput.value + "%";
        if (window.PHONO_SOUND) {
          window.PHONO_SOUND.setVolume(Number(el.soundVolumeInput.value) / 100);
        }
      });
    }

    if (el.soundPreviewBtn) {
      el.soundPreviewBtn.addEventListener("click", function () {
        if (!window.PHONO_SOUND) return;
        window.PHONO_SOUND.setMode(el.soundModeSelect.value);
        window.PHONO_SOUND.setVolume(Number(el.soundVolumeInput.value) / 100);
        window.PHONO_SOUND.togglePlay();
      });
    }

    if (el.soundAudioFileInput) {
      el.soundAudioFileInput.addEventListener("change", function () {
        const file = el.soundAudioFileInput.files && el.soundAudioFileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async function () {
          try {
            showToast("Mengunggah audio...");
            const result = await apiFetch("/api/upload-audio", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                filename: file.name,
                dataUrl: String(reader.result || ""),
              }),
            });
            if (!result.res.ok) throw new Error(result.data.error || "Gagal unggah audio.");
            el.soundCustomUrlInput.value = result.data.audioUrl;
            el.soundCustomUrlInput.dataset.audioUrl = result.data.audioUrl || "";
            el.soundCustomUrlInput.dataset.audioTitle = result.data.title || "";
            el.soundModeSelect.value = "custom";
            showToast("Audio berhasil diunggah");
          } catch (err) {
            showToast(err.message || "Gagal unggah audio.");
          }
        };
        reader.readAsDataURL(file);
      });
    }

    if (el.soundAdminForm) {
      el.soundAdminForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          const customAudioUrl = el.soundCustomUrlInput.value.trim();
          const savedTitle =
            el.soundCustomUrlInput.dataset.audioUrl === customAudioUrl
              ? (el.soundCustomUrlInput.dataset.audioTitle || "").trim()
              : "";
          const payload = {
            mode: el.soundModeSelect.value,
            customAudioUrl: customAudioUrl,
            customAudioTitle: savedTitle || "Musik Custom Studio",
            volume: Number(el.soundVolumeInput.value) / 100,
            sfxEnabled: el.soundSfxInput.checked,
          };
          const result = await apiFetch("/api/sound-settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!result.res.ok) throw new Error(result.data.error || "Gagal menyimpan sound.");
          if (typeof window.BroadcastChannel === "function") {
            const soundCh = new window.BroadcastChannel("phono_sound_sync");
            soundCh.postMessage({ settings: result.data.settings });
            soundCh.close();
          }
          showToast("Pengaturan musik & sound disimpan");
        } catch (err) {
          showToast(err.message || "Gagal menyimpan pengaturan sound.");
        }
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!el.adminPreviewModal.hidden) el.adminPreviewModal.hidden = true;
        if (!el.changePassModal.hidden) el.changePassModal.hidden = true;
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        if (state.authenticated && !el.adminWorkspaceWrap.hidden) {
          e.preventDefault();
          if (el.articleForm.requestSubmit) {
            el.articleForm.requestSubmit();
          }
        }
      }
    });

    window.addEventListener("beforeunload", function (e) {
      if (state.authenticated && state.dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
  }

  bindEvents();
  checkAuthStatus();
})();
