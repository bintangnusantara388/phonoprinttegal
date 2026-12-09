(function () {
  "use strict";

  const STORAGE_KEY = "phono_admin_articles_v1";
  const SYNC_EVENT_KEY = "phono_articles_sync_ts";
  const PREVIEW_CACHE_KEY = "phono_articles_preview_v1";
  const SOUND_PREVIEW_KEY = "phono_sound_preview_v1";
  const GITHUB_SESSION_KEY = "phono_github_session_v1";
  const DEFAULT_GITHUB_REPO = "bintangnusantara388/phonoprinttegal";
  const DEFAULT_GITHUB_BRANCH = "main";
  const MAX_LOCAL_IMAGE_BYTES = 8 * 1024 * 1024;
  const MAX_VERCEL_API_BYTES = 3 * 1024 * 1024;
  const MAX_AUDIO_BYTES = 12 * 1024 * 1024;
  const DEFAULT_DATA =
    (window.PHONO_CATALOG && window.PHONO_CATALOG.DOCUMENTATION_GALLERY) || [];

  const syncChannel =
    typeof window.BroadcastChannel === "function"
      ? new window.BroadcastChannel("phono_articles_sync")
      : null;

  const state = {
    articles: [],
    photoLibrary: [],
    uploadedPreviewMap: Object.create(null),
    authenticated: false,
    initialized: false,
    cloudAuthConfigured: false,
    githubConfigured: false,
    username: null,
    runtime: "local",
    cloudMode: "local",
    transport: "local",
    githubRepoDefault: DEFAULT_GITHUB_REPO,
    githubBranchDefault: DEFAULT_GITHUB_BRANCH,
    githubRawBase: "",
    githubSession: null,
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
    cloudEnvNotice: document.getElementById("cloudEnvNotice"),
    githubAltDetails: document.getElementById("githubAltDetails"),
    githubLoginError: document.getElementById("githubLoginError"),
    githubLoginForm: document.getElementById("githubLoginForm"),
    githubTokenInput: document.getElementById("githubTokenInput"),
    githubRememberInput: document.getElementById("githubRememberInput"),
    githubRepoInput: document.getElementById("githubRepoInput"),
    githubBranchInput: document.getElementById("githubBranchInput"),
    githubLoginSubmitBtn: document.getElementById("githubLoginSubmitBtn"),
    cloudSyncBanner: document.getElementById("cloudSyncBanner"),
    cloudSyncText: document.getElementById("cloudSyncText"),
    cloudSyncCommitLink: document.getElementById("cloudSyncCommitLink"),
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
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),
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
      if (state.transport === "github" || state.transport === "cloud-api") {
        window.localStorage.setItem(
          PREVIEW_CACHE_KEY,
          JSON.stringify({
            ts: Date.now(),
            githubRawBase: getGithubRawBase(),
            articles: articles,
          })
        );
      }
    } catch (_err) {
      // Ignore storage quota issues
    }
    if (syncChannel) {
      syncChannel.postMessage({ type: "articles-updated", articles: articles });
    }
  }

  function sanitizeSlugClient(input, fallback) {
    const base = String(input || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    return base || fallback;
  }

  function normalizeArticleClient(input, existingId) {
    const title = String(input.title || "").trim();
    const category = String(input.category || "Dokumentasi Produksi").trim();
    const desc = String(input.desc || "").trim();
    if (!title || !desc) {
      throw new Error("Judul dan ringkasan wajib diisi.");
    }
    const rawParagraphs = Array.isArray(input.article)
      ? input.article
      : String(input.article || "").split(/\n\s*\n/);
    const article = rawParagraphs
      .map(function (p) {
        return String(p || "").trim();
      })
      .filter(Boolean);
    if (article.length === 0) article.push(desc);

    const rawSpecs = Array.isArray(input.specs)
      ? input.specs
      : String(input.specs || "").split(",");
    const specs = rawSpecs
      .map(function (s) {
        return String(s || "").trim();
      })
      .filter(Boolean);

    const id = existingId || sanitizeSlugClient(input.id || title, "artikel-" + Date.now());
    const ctaLabel = String(input.ctaLabel || "Konsultasi Produk Ini").trim();
    const defaultWaText =
      "Halo *PHONO PRINT TEGAL*, saya tertarik dengan layanan: " + title + ".";
    const href = String(
      input.href ||
        "https://wa.me/6285117010026?text=" + encodeURIComponent(defaultWaText)
    ).trim();

    return {
      id: id,
      status: input.status === "draft" ? "draft" : "published",
      category: category,
      readTime: String(input.readTime || "Studi Produksi").trim(),
      title: title,
      desc: desc,
      specs: specs,
      article: article,
      imageUrl: String(input.imageUrl || "assets/docs/studio-toko.jpg").trim(),
      isWide: Boolean(input.isWide),
      ctaLabel: ctaLabel,
      href: href,
      updatedAt: new Date().toISOString(),
    };
  }

  function bytesToBase64(uint8) {
    const chunks = [];
    const chunkSize = 0x8000;
    for (let i = 0; i < uint8.length; i += chunkSize) {
      chunks.push(String.fromCharCode.apply(null, uint8.subarray(i, i + chunkSize)));
    }
    return window.btoa(chunks.join(""));
  }

  function utf8ToBase64(str) {
    if (typeof window.TextEncoder === "function") {
      return bytesToBase64(new window.TextEncoder().encode(String(str)));
    }
    return window.btoa(unescape(encodeURIComponent(String(str))));
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || "").replace(/\s+/g, "");
    const binary = window.atob(clean);
    if (typeof window.TextDecoder === "function") {
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new window.TextDecoder("utf-8").decode(bytes);
    }
    return decodeURIComponent(escape(binary));
  }

  function dataUrlToBytes(dataUrl) {
    const commaIdx = String(dataUrl || "").indexOf(",");
    const b64 = commaIdx >= 0 ? String(dataUrl).slice(commaIdx + 1) : String(dataUrl || "");
    const binary = window.atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { base64: b64, byteLength: bytes.length };
  }

  function getGithubRawBase() {
    if (state.githubSession) {
      return (
        "https://raw.githubusercontent.com/" +
        state.githubSession.repo +
        "/" +
        state.githubSession.branch +
        "/"
      );
    }
    return (
      state.githubRawBase ||
      "https://raw.githubusercontent.com/" +
        state.githubRepoDefault +
        "/" +
        state.githubBranchDefault +
        "/"
    );
  }

  function resolveAdminImageUrl(url) {
    const clean = String(url || "").trim() || "assets/docs/studio-toko.jpg";
    return state.uploadedPreviewMap[clean] || clean;
  }

  function bindImageFallback(imgEl, originalUrl) {
    const clean = String(originalUrl || "").trim() || "assets/docs/studio-toko.jpg";
    imgEl.src = resolveAdminImageUrl(clean);
    imgEl.onerror = function () {
      const triedRaw = imgEl.dataset.triedRaw === "1";
      if (!triedRaw && !/^https?:|^data:/i.test(clean) && state.transport !== "local") {
        imgEl.dataset.triedRaw = "1";
        imgEl.src = getGithubRawBase() + clean.replace(/^\/+/, "");
        return;
      }
      imgEl.onerror = null;
      imgEl.src = "assets/docs/studio-toko.jpg";
    };
  }

  function updateCloudSyncBanner(commitUrl, customText) {
    if (!el.cloudSyncBanner || !el.cloudSyncText || !el.cloudSyncCommitLink) return;
    if (state.transport !== "github" && state.transport !== "cloud-api") {
      el.cloudSyncBanner.hidden = true;
      return;
    }
    el.cloudSyncBanner.hidden = false;
    if (state.transport === "cloud-api" && !state.githubConfigured) {
      el.cloudSyncText.textContent =
        customText ||
        "Login online aktif • Tambahkan GITHUB_TOKEN di Vercel (Settings → Environment Variables) agar edit/upload otomatis terbit ke website, atau klik Export JSON.";
      el.cloudSyncCommitLink.hidden = true;
      return;
    }
    el.cloudSyncText.textContent =
      customText ||
      "Mode Cloud Aktif (" +
        (state.githubSession ? state.githubSession.repo : state.githubRepoDefault) +
        ") • Setiap perubahan tersimpan ke GitHub & auto-deploy ke Vercel (±20–30 detik).";
    if (commitUrl) {
      el.cloudSyncCommitLink.href = commitUrl;
      el.cloudSyncCommitLink.hidden = false;
    } else {
      el.cloudSyncCommitLink.hidden = true;
    }
  }

  function saveGithubSessionStorage(sessionObj, remember) {
    const serialized = JSON.stringify(sessionObj);
    try {
      window.sessionStorage.setItem(GITHUB_SESSION_KEY, serialized);
    } catch (_err) {
      // Ignore
    }
    try {
      if (remember) {
        window.localStorage.setItem(GITHUB_SESSION_KEY, serialized);
      } else {
        window.localStorage.removeItem(GITHUB_SESSION_KEY);
      }
    } catch (_err) {
      // Ignore
    }
  }

  function readSavedGithubSession() {
    const storages = [window.sessionStorage, window.localStorage];
    for (let i = 0; i < storages.length; i += 1) {
      try {
        const raw = storages[i] && storages[i].getItem(GITHUB_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.token && parsed.repo) return parsed;
        }
      } catch (_err) {
        // Ignore parse error
      }
    }
    return null;
  }

  function clearSavedGithubSession() {
    [window.sessionStorage, window.localStorage].forEach(function (storage) {
      try {
        if (storage) storage.removeItem(GITHUB_SESSION_KEY);
      } catch (_err) {
        // Ignore
      }
    });
  }

  async function ghApiFetch(sessionObj, apiPath, init) {
    const url = "https://api.github.com/repos/" + sessionObj.repo + apiPath;
    const hasBody = Boolean(init && init.body);
    const headers = {
      Authorization: "Bearer " + sessionObj.token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (hasBody) headers["Content-Type"] = "application/json";
    const res = await fetch(
      url,
      Object.assign({}, init || {}, {
        headers: Object.assign(headers, (init && init.headers) || {}),
      })
    );
    const data = await res.json().catch(function () {
      return {};
    });
    return { res: res, data: data };
  }

  async function verifyGithubSession(candidate) {
    const cleanRepo = String(candidate.repo || DEFAULT_GITHUB_REPO).trim();
    const cleanBranch = String(candidate.branch || DEFAULT_GITHUB_BRANCH).trim() || DEFAULT_GITHUB_BRANCH;
    const cleanToken = String(candidate.token || "").trim();
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(cleanRepo)) {
      throw new Error("Format repositori harus owner/nama-repo.");
    }
    if (!cleanToken) {
      throw new Error("Token GitHub wajib diisi.");
    }
    const tempSession = { token: cleanToken, repo: cleanRepo, branch: cleanBranch };
    const { res, data } = await ghApiFetch(tempSession, "", { method: "GET", cache: "no-store" });
    if (!res.ok) {
      if (res.status === 401) throw new Error("Token GitHub tidak valid atau kedaluwarsa.");
      if (res.status === 404) {
        throw new Error("Repositori tidak ditemukan atau token belum diberi akses ke repo.");
      }
      throw new Error((data && data.message) || "Gagal verifikasi repositori GitHub.");
    }
    if (data.permissions && data.permissions.push === false && !data.permissions.admin && !data.permissions.maintain) {
      throw new Error("Token hanya memiliki akses baca. Aktifkan izin Contents: Read and write.");
    }
    tempSession.owner = (data.owner && data.owner.login) || cleanRepo.split("/")[0];
    return tempSession;
  }

  async function ghReadFile(filePath) {
    const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
    const { res, data } = await ghApiFetch(
      state.githubSession,
      "/contents/" + encodedPath + "?ref=" + encodeURIComponent(state.githubSession.branch),
      { method: "GET", cache: "no-store" }
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error((data && data.message) || "Gagal membaca file dari GitHub.");
    return {
      sha: data.sha,
      text: base64ToUtf8(data.content || ""),
    };
  }

  async function ghWriteFile(filePath, base64Content, commitMessage, sha) {
    const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
    const payload = {
      message: commitMessage,
      content: base64Content,
      branch: state.githubSession.branch,
    };
    if (sha) payload.sha = sha;
    const { res, data } = await ghApiFetch(state.githubSession, "/contents/" + encodedPath, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = new Error((data && data.message) || "Gagal menyimpan ke GitHub.");
      err.statusCode = res.status;
      throw err;
    }
    const commitUrl = data && data.commit && data.commit.html_url;
    updateCloudSyncBanner(
      commitUrl,
      "Perubahan terakhir tersimpan ke GitHub (" +
        state.githubSession.repo +
        ") • Website publik otomatis ter-update Vercel ±20–30 detik."
    );
    return {
      sha: data && data.content && data.content.sha,
      commitUrl: commitUrl,
    };
  }

  async function ghMutateJson(filePath, defaultValue, mutatorFn, commitMessage) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const existing = await ghReadFile(filePath);
      let current = defaultValue;
      if (existing && existing.text) {
        try {
          current = JSON.parse(existing.text);
        } catch (_err) {
          current = defaultValue;
        }
      }
      const nextValue = mutatorFn(current);
      try {
        const res = await ghWriteFile(
          filePath,
          utf8ToBase64(JSON.stringify(nextValue, null, 2) + "\n"),
          commitMessage,
          existing ? existing.sha : undefined
        );
        return { value: nextValue, commitUrl: res.commitUrl };
      } catch (err) {
        if (err && err.statusCode === 409 && attempt === 0) continue;
        throw err;
      }
    }
    throw new Error("Terjadi konflik pembaruan di GitHub. Silakan coba simpan ulang.");
  }

  async function ghListImageFiles(dirPath) {
    const encodedPath = dirPath.split("/").map(encodeURIComponent).join("/");
    const { res, data } = await ghApiFetch(
      state.githubSession,
      "/contents/" + encodedPath + "?ref=" + encodeURIComponent(state.githubSession.branch),
      { method: "GET", cache: "no-store" }
    );
    if (!res.ok || !Array.isArray(data)) return [];
    return data
      .filter(function (entry) {
        return entry && entry.type === "file" && /\.(jpg|jpeg|png|webp)$/i.test(entry.name);
      })
      .map(function (entry) {
        const rel = dirPath + "/" + entry.name;
        if (entry.download_url && !state.uploadedPreviewMap[rel]) {
          state.uploadedPreviewMap[rel] = entry.download_url;
        }
        return rel;
      });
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
      el.storageStatusText.textContent = "Dibuka melalui berkas file://";
      return;
    }

    el.offlineAuthNotice.hidden = true;

    if (state.authenticated) {
      el.authGateSection.hidden = true;
      el.setupCard.hidden = true;
      el.loginCard.hidden = true;
      el.adminWorkspaceWrap.hidden = false;
      el.adminHeaderControls.hidden = false;
      el.changePassBtn.hidden = state.transport !== "local";
      if (state.transport === "github") {
        el.adminUserBadge.textContent = "GitHub: " + (state.username || "admin");
        el.storageStatusText.textContent =
          "Mode Online (" + state.githubSession.repo + ") • Auto-deploy Vercel";
      } else if (state.transport === "cloud-api") {
        el.adminUserBadge.textContent = "Cloud: " + (state.username || "admin");
        el.storageStatusText.textContent = state.githubConfigured
          ? "Sesi Cloud Aktif • Sinkron GitHub"
          : "Sesi Cloud Aktif • Perlu GITHUB_TOKEN";
      } else {
        el.adminUserBadge.textContent = "Masuk: " + (state.username || "admin");
        el.storageStatusText.textContent = "Sesi Admin Aktif • Simpan Permanen";
      }
      updateCloudSyncBanner(null, "");
      return;
    }

    el.adminWorkspaceWrap.hidden = true;
    el.adminHeaderControls.hidden = true;
    el.cloudSyncBanner.hidden = true;
    el.authGateSection.hidden = false;

    if (state.runtime === "local" && !state.initialized) {
      el.setupCard.hidden = false;
      el.loginCard.hidden = true;
      el.storageStatusText.textContent = "Pengaturan Akun Admin Pertama";
    } else {
      el.setupCard.hidden = true;
      el.loginCard.hidden = false;
      if (el.cloudEnvNotice) {
        el.cloudEnvNotice.hidden = state.runtime === "local" || state.cloudAuthConfigured;
      }
      if (el.githubAltDetails) {
        el.githubAltDetails.hidden = state.runtime === "local";
      }
      el.storageStatusText.textContent =
        state.runtime === "local"
          ? "Login Diperlukan"
          : state.cloudAuthConfigured
          ? "Login Admin Online"
          : "Login Admin • Siapkan Akun Vercel";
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

  async function tryRestoreGithubSession(prefillRepo, prefillBranch) {
    if (prefillRepo) state.githubRepoDefault = prefillRepo;
    if (prefillBranch) state.githubBranchDefault = prefillBranch;
    if (el.githubRepoInput && prefillRepo) el.githubRepoInput.value = prefillRepo;
    if (el.githubBranchInput && prefillBranch) el.githubBranchInput.value = prefillBranch;

    const saved = readSavedGithubSession();
    if (saved) {
      try {
        const verified = await verifyGithubSession(saved);
        state.githubSession = verified;
        state.transport = "github";
        state.authenticated = true;
        state.username = verified.owner;
        applyAuthUi(false);
        await Promise.all([loadArticles(), loadPhotoLibrary(), loadSoundSettings()]);
        return true;
      } catch (_err) {
        clearSavedGithubSession();
      }
    }
    return false;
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
        if (result.data.runtime === "vercel") {
          state.runtime = "vercel";
          state.cloudAuthConfigured = Boolean(result.data.cloudAuthConfigured);
          state.githubConfigured = Boolean(result.data.githubConfigured);
          state.githubRepoDefault = result.data.githubRepo || DEFAULT_GITHUB_REPO;
          state.githubBranchDefault = result.data.githubBranch || DEFAULT_GITHUB_BRANCH;

          if (await tryRestoreGithubSession(state.githubRepoDefault, state.githubBranchDefault)) {
            return;
          }

          state.cloudMode = "cloud-api";
          state.transport = "cloud-api";
        } else {
          state.runtime = "local";
          state.cloudMode = "local";
          state.transport = "local";
          state.cloudAuthConfigured = true;
        }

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
        state.runtime = "static";
        state.cloudAuthConfigured = false;
        state.cloudMode = "github";
        state.transport = "github";
        if (!(await tryRestoreGithubSession(DEFAULT_GITHUB_REPO, DEFAULT_GITHUB_BRANCH))) {
          state.authenticated = false;
          state.username = null;
          applyAuthUi(false);
        }
        return;
      }
    } catch (_err) {
      state.runtime = "static";
      state.cloudAuthConfigured = false;
      state.cloudMode = "github";
      state.transport = "github";
      if (!(await tryRestoreGithubSession(DEFAULT_GITHUB_REPO, DEFAULT_GITHUB_BRANCH))) {
        state.authenticated = false;
        state.username = null;
        applyAuthUi(false);
      }
      return;
    }
    state.authenticated = false;
    state.initialized = true;
    applyAuthUi(false);
    showAuthAlert(el.loginError, "Tidak dapat menghubungi server admin.");
  }

  function applySoundSettingsToForm(s) {
    if (!s) return;
    el.soundModeSelect.value = s.mode || "classic";
    const pct = Math.round((Number(s.volume) || 0.45) * 100);
    el.soundVolumeInput.value = String(pct);
    el.soundVolumeLabel.textContent = pct + "%";
    el.soundCustomUrlInput.value = s.customAudioUrl || "";
    el.soundCustomUrlInput.dataset.audioUrl = s.customAudioUrl || "";
    el.soundCustomUrlInput.dataset.audioTitle = s.customAudioTitle || "";
    el.soundSfxInput.checked = s.sfxEnabled !== false;
  }

  async function loadSoundSettings() {
    if (!el.soundAdminForm) return;
    try {
      if (state.transport === "github") {
        const remote = await ghReadFile("data/sound-settings.json");
        if (remote && remote.text) {
          applySoundSettingsToForm(JSON.parse(remote.text));
          return;
        }
      } else {
        const result = await apiFetch("/api/sound-settings", { cache: "no-store" });
        if (result.res.ok && result.data.settings) {
          applySoundSettingsToForm(result.data.settings);
          return;
        }
      }
    } catch (_err) {
      // Keep defaults
    }
  }

  async function loadPhotoLibrary() {
    try {
      if (state.transport === "github") {
        const [uploads, docs] = await Promise.all([
          ghListImageFiles("assets/uploads"),
          ghListImageFiles("assets/docs"),
        ]);
        const merged = uploads.reverse().concat(docs);
        if (merged.length) {
          state.photoLibrary = merged;
          renderPhotoLibrary();
          return;
        }
      } else {
        const result = await apiFetch("/api/uploads", { cache: "no-store" });
        if (result.res.ok) {
          const uploads = Array.isArray(result.data.uploads) ? result.data.uploads : [];
          const docs = Array.isArray(result.data.docs) ? result.data.docs : [];
          state.photoLibrary = uploads.concat(docs);
          renderPhotoLibrary();
          return;
        }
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
      bindImageFallback(img, url);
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
    let loaded = null;
    if (state.transport === "github") {
      try {
        const remote = await ghReadFile("data/articles.json");
        if (remote && remote.text) {
          const parsed = JSON.parse(remote.text);
          if (Array.isArray(parsed)) loaded = parsed;
        }
      } catch (_err) {
        loaded = null;
      }
    } else {
      const result = await apiFetch("/api/articles", { cache: "no-store" });
      if (result.res.ok && Array.isArray(result.data.articles)) {
        loaded = result.data.articles;
      }
    }

    state.articles = Array.isArray(loaded) ? loaded : cloneDefaults();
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
      bindImageFallback(el.uploadPreviewImg, clean);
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
    if (state.transport === "github") {
      const normalized = nextArticles.map(function (item) {
        return normalizeArticleClient(item, item.id);
      });
      const ghRes = await ghMutateJson(
        "data/articles.json",
        [],
        function () {
          return normalized;
        },
        "Update articles list via Online Admin"
      );
      state.articles = ghRes.value;
    } else {
      const result = await apiFetch("/api/articles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: nextArticles }),
      });
      if (!result.res.ok) {
        throw new Error(result.data.error || "Gagal menyinkronkan ke server.");
      }
      state.articles = result.data.articles;
    }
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
      bindImageFallback(img, item.imageUrl || "assets/docs/studio-toko.jpg");
      img.alt = item.title;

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
      const parsedData = dataUrlToBytes(prepared.dataUrl);
      const maxAllowed =
        state.transport === "cloud-api" ? MAX_VERCEL_API_BYTES : MAX_LOCAL_IMAGE_BYTES;
      if (parsedData.byteLength === 0 || parsedData.byteLength > maxAllowed) {
        throw new Error(
          state.transport === "cloud-api"
            ? "Ukuran foto terkompresi masih di atas 3 MB untuk mode API Vercel. Perkecil gambar terlebih dahulu."
            : "Ukuran gambar maksimal 8 MB."
        );
      }

      let imageUrl = "";
      if (state.transport === "github") {
        const dotIdx = String(prepared.filename || "").lastIndexOf(".");
        const rawBase = dotIdx > 0 ? prepared.filename.slice(0, dotIdx) : prepared.filename || "foto";
        const ext =
          prepared.dataUrl.indexOf("image/png") !== -1
            ? ".png"
            : prepared.dataUrl.indexOf("image/webp") !== -1
            ? ".webp"
            : ".jpg";
        const fileName = Date.now() + "-" + sanitizeSlugClient(rawBase, "foto") + ext;
        imageUrl = "assets/uploads/" + fileName;
        await ghWriteFile(imageUrl, parsedData.base64, "Upload photo " + fileName);
      } else {
        const result = await apiFetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(prepared),
        });
        if (!result.res.ok) throw new Error(result.data.error || "Gagal unggah foto.");
        imageUrl = result.data.imageUrl;
      }

      state.uploadedPreviewMap[imageUrl] = prepared.dataUrl;
      el.imageUrlInput.value = imageUrl;
      state.dirty = true;
      await loadPhotoLibrary();
      updatePhotoPreview(imageUrl);
      showToast(
        state.transport === "github"
          ? "Foto tersimpan ke GitHub (auto-deploy ±20–30 dtk)"
          : "Foto berhasil diunggah"
      );
    } catch (err) {
      showToast(err.message || "Gagal mengunggah foto.");
    }
  }

  function openPreview() {
    const payload = collectFormPayload();
    el.prevCategory.textContent = payload.category + " • " + payload.readTime;
    el.prevTitle.textContent = payload.title || "Judul Artikel Preview";
    bindImageFallback(el.prevImage, payload.imageUrl);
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

    if (el.githubLoginForm) {
      el.githubLoginForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        showAuthAlert(el.githubLoginError, "");
        const token = el.githubTokenInput.value.trim();
        const repo = el.githubRepoInput.value.trim() || state.githubRepoDefault;
        const branch = el.githubBranchInput.value.trim() || state.githubBranchDefault;
        const remember = Boolean(el.githubRememberInput && el.githubRememberInput.checked);

        if (el.githubLoginSubmitBtn) {
          el.githubLoginSubmitBtn.disabled = true;
          el.githubLoginSubmitBtn.textContent = "Memverifikasi Token GitHub...";
        }

        try {
          const verified = await verifyGithubSession({
            token: token,
            repo: repo,
            branch: branch,
          });
          saveGithubSessionStorage(verified, remember);
          state.githubSession = verified;
          state.cloudMode = "github";
          state.transport = "github";
          state.authenticated = true;
          state.username = verified.owner;
          el.githubTokenInput.value = "";
          applyAuthUi(false);
          await Promise.all([loadArticles(), loadPhotoLibrary(), loadSoundSettings()]);
          showToast("Terhubung ke Admin Online (" + verified.repo + ")");
        } catch (err) {
          showAuthAlert(
            el.githubLoginError,
            (err && err.message) || "Gagal verifikasi token GitHub."
          );
        } finally {
          if (el.githubLoginSubmitBtn) {
            el.githubLoginSubmitBtn.disabled = false;
            el.githubLoginSubmitBtn.textContent = "Masuk & Hubungkan Admin Online";
          }
        }
      });
    }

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
      if (state.runtime !== "local" && !state.cloudAuthConfigured) {
        showAuthAlert(
          el.loginError,
          "Akun login online belum diatur di Vercel. Tambahkan ADMIN_USERNAME & ADMIN_PASSWORD di Vercel Environment Variables, atau masuk via 'Alternatif: Masuk dengan Token GitHub' di bawah."
        );
        return;
      }

      const username = el.loginUsername.value.trim();
      const password = el.loginPassword.value;
      if (el.loginSubmitBtn) {
        el.loginSubmitBtn.disabled = true;
        el.loginSubmitBtn.textContent = "Memeriksa akun...";
      }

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
        state.transport = state.runtime === "local" ? "local" : "cloud-api";
        state.username = result.data.username;
        el.loginPassword.value = "";
        applyAuthUi(false);
        await Promise.all([loadArticles(), loadPhotoLibrary(), loadSoundSettings()]);
        showToast("Login berhasil");
      } catch (_err) {
        showAuthAlert(el.loginError, "Gagal terhubung ke server.");
      } finally {
        if (el.loginSubmitBtn) {
          el.loginSubmitBtn.disabled = false;
          el.loginSubmitBtn.textContent = "Masuk ke Dashboard Admin";
        }
      }
    });

    el.logoutBtn.addEventListener("click", async function () {
      if (state.dirty && !window.confirm("Ada perubahan artikel yang belum disimpan. Tetap logout?")) {
        return;
      }
      if (state.transport === "github") {
        clearSavedGithubSession();
        state.githubSession = null;
      } else {
        try {
          await apiFetch("/api/auth/logout", { method: "POST" });
        } catch (_err) {
          // Proceed with local logout state cleanup
        }
      }
      state.authenticated = false;
      state.username = null;
      resetForm();
      applyAuthUi(false);
      showAuthAlert(el.loginError, "");
      showAuthAlert(el.githubLoginError, "");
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
        if (state.transport === "github") {
          const ghRes = await ghMutateJson(
            "data/articles.json",
            [],
            function (current) {
              const list = Array.isArray(current) ? current.slice() : [];
              if (editId) {
                const idx = list.findIndex(function (a) {
                  return a.id === editId;
                });
                const updated = normalizeArticleClient(payload, editId);
                if (idx >= 0) list[idx] = updated;
                else list.unshift(updated);
              } else {
                let candidateId = sanitizeSlugClient(payload.title, "artikel-" + Date.now());
                if (
                  list.some(function (a) {
                    return a.id === candidateId;
                  })
                ) {
                  candidateId = candidateId + "-" + String(Date.now()).slice(-4);
                }
                const created = normalizeArticleClient(payload, candidateId);
                if (payload.position === "bottom") list.push(created);
                else list.unshift(created);
              }
              return list;
            },
            (editId ? "Update article: " : "Publish article: ") + payload.title
          );
          state.articles = ghRes.value;
        } else {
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
        }
        saveLocalCache(state.articles);
        renderStats();
        renderCategoryFilterOptions();
        renderArticlesList();
        resetForm();
        showToast(
          state.transport === "github"
            ? "Tersimpan ke GitHub (auto-deploy ±20–30 dtk)"
            : editId
            ? "Artikel diperbarui"
            : "Artikel baru dipublikasikan"
        );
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
            const dataUrl = String(reader.result || "");
            const parsedBytes = dataUrlToBytes(dataUrl);
            const maxAudio =
              state.transport === "cloud-api" ? MAX_VERCEL_API_BYTES : MAX_AUDIO_BYTES;
            if (parsedBytes.byteLength === 0 || parsedBytes.byteLength > maxAudio) {
              throw new Error(
                state.transport === "cloud-api"
                  ? "Ukuran unggahan audio via API Vercel maksimal 3 MB (gunakan login Token GitHub untuk hingga 12 MB)."
                  : "Ukuran file audio maksimal 12 MB."
              );
            }

            let audioUrl = "";
            let title = file.name.replace(/\.[^.]+$/, "") || "Musik Latar";
            if (state.transport === "github") {
              const match = /^data:audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|x-m4a);base64,/i.exec(dataUrl);
              if (!match) {
                throw new Error("Format audio harus MP3, WAV, OGG, atau M4A valid.");
              }
              const mimeSub = match[1].toLowerCase();
              const ext =
                mimeSub === "wav" || mimeSub === "x-wav"
                  ? ".wav"
                  : mimeSub === "ogg"
                  ? ".ogg"
                  : mimeSub === "mp4" || mimeSub === "x-m4a"
                  ? ".m4a"
                  : ".mp3";
              const fileName = Date.now() + "-" + sanitizeSlugClient(title, "musik") + ext;
              audioUrl = "assets/audio/" + fileName;
              await ghWriteFile(audioUrl, parsedBytes.base64, "Upload audio " + fileName);
            } else {
              const result = await apiFetch("/api/upload-audio", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  filename: file.name,
                  dataUrl: dataUrl,
                }),
              });
              if (!result.res.ok) throw new Error(result.data.error || "Gagal unggah audio.");
              audioUrl = result.data.audioUrl;
              title = result.data.title || title;
            }

            el.soundCustomUrlInput.value = audioUrl;
            el.soundCustomUrlInput.dataset.audioUrl = audioUrl || "";
            el.soundCustomUrlInput.dataset.audioTitle = title || "";
            el.soundModeSelect.value = "custom";
            showToast(
              state.transport === "github"
                ? "Audio diunggah ke GitHub (klik Simpan Pengaturan Sound)"
                : "Audio berhasil diunggah"
            );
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
            volume: Math.min(1, Math.max(0.05, Number(el.soundVolumeInput.value) / 100 || 0.45)),
            sfxEnabled: el.soundSfxInput.checked,
          };

          let savedSettings = null;
          if (state.transport === "github") {
            const nextSettings = Object.assign({}, payload, {
              updatedAt: new Date().toISOString(),
            });
            const ghRes = await ghMutateJson(
              "data/sound-settings.json",
              {},
              function () {
                return nextSettings;
              },
              "Update sound settings via Online Admin"
            );
            savedSettings = ghRes.value;
          } else {
            const result = await apiFetch("/api/sound-settings", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            if (!result.res.ok) throw new Error(result.data.error || "Gagal menyimpan sound.");
            savedSettings = result.data.settings;
          }

          if (state.transport === "github" || state.transport === "cloud-api") {
            try {
              window.localStorage.setItem(
                SOUND_PREVIEW_KEY,
                JSON.stringify({
                  ts: Date.now(),
                  githubRawBase: getGithubRawBase(),
                  settings: savedSettings,
                })
              );
            } catch (_err) {
              // Ignore storage errors
            }
          }

          if (typeof window.BroadcastChannel === "function") {
            const soundCh = new window.BroadcastChannel("phono_sound_sync");
            soundCh.postMessage({ settings: savedSettings });
            soundCh.close();
          }
          showToast(
            state.transport === "github"
              ? "Musik & sound disimpan ke GitHub (auto-deploy ±20–30 dtk)"
              : "Pengaturan musik & sound disimpan"
          );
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
