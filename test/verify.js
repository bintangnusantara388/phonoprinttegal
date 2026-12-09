const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createServer } = require("../server");

const ROOT = path.resolve(__dirname, "..");

function loadCatalogInVm() {
  const code = fs.readFileSync(path.join(ROOT, "data/themes.js"), "utf8");
  const context = { window: {} };
  vm.runInNewContext(code, context);
  return context.window.PHONO_CATALOG;
}

function testCatalogIntegrity() {
  const catalog = loadCatalogInVm();
  assert(catalog, "PHONO_CATALOG should exist on window");
  assert.strictEqual(catalog.THEMES.length, 120, "Must contain all 120 themes");
  assert.strictEqual(Object.keys(catalog.CATEGORY_META).length, 19, "Must have 19 categories");
  assert.strictEqual(catalog.FEATURES.length, 12, "Must have 12 web features");

  const slugs = new Set();
  const collectionIds = new Set(catalog.COLLECTIONS.map((c) => c.id));

  catalog.THEMES.forEach((t, idx) => {
    assert(!slugs.has(t.slug), "Duplicate slug found: " + t.slug);
    slugs.add(t.slug);
    assert.strictEqual(t.index, idx + 1);
    assert(t.demoUrl.startsWith("https://app.smstory.id/pilihan-tema/"));
    assert(t.demoUrl.endsWith("?sr=phono-print-tegal"));
    assert(t.imageUrl.startsWith("https://app.smstory.id/assets/uploads/template/"));
    assert(t.orderUrl.startsWith("https://wa.me/6285117010026?text="));
    assert(collectionIds.has(t.collection), "Invalid collection for " + t.slug);
  });

  const adatThemes = catalog.THEMES.filter((t) => t.category === "adat");
  assert.strictEqual(adatThemes.length, 3, "Adat category should contain 3 themes");

  const galleryFeature = catalog.FEATURES.find((f) => f.icon === "image");
  assert.strictEqual(galleryFeature.title, "Galeri Foto Pre-Wedding", "Gallery feature should match updated copy");

  assert.strictEqual(catalog.PACKAGES.length, 3, "Must have 3 pricing packages");
  assert.strictEqual(catalog.PRINTING_SERVICES.length, 4, "Must have 4 physical printing pillars");
  assert.strictEqual(catalog.EXTRA_SERVICES.length, 3, "Must have 3 digital add-on services");
  assert.strictEqual(catalog.DOCUMENTATION_GALLERY.length, 5, "Must have 5 documentation photos");

  catalog.DOCUMENTATION_GALLERY.forEach((doc) => {
    const filePath = path.join(ROOT, doc.imageUrl);
    assert(fs.existsSync(filePath), "Documentation image missing on disk: " + doc.imageUrl);
    assert(Array.isArray(doc.article) && doc.article.length >= 3, "Missing production article paragraphs for " + doc.id);
    assert(Array.isArray(doc.specs) && doc.specs.length >= 2, "Missing production specs for " + doc.id);
  });

  console.log("✓ Catalog integrity test passed (120 themes, 19 categories, 12 features, 3 packages, 4 printing pillars, 5 doc photos)");
}

function testHtmlDomBindings() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");

  const idMatches = [...appJs.matchAll(/document\.getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  assert(idMatches.length >= 25, "Expected element ID references in app.js");

  idMatches.forEach((id) => {
    assert(
      html.includes('id="' + id + '"'),
      'index.html is missing required element id="' + id + '"'
    );
  });

  const adminHtml = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8");
  const adminJs = fs.readFileSync(path.join(ROOT, "admin.js"), "utf8");
  const adminIds = [...adminJs.matchAll(/document\.getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  assert(adminIds.length >= 20, "Expected element ID references in admin.js");
  adminIds.forEach((id) => {
    assert(
      adminHtml.includes('id="' + id + '"'),
      'admin.html is missing required element id="' + id + '"'
    );
  });

  const soundJs = fs.readFileSync(path.join(ROOT, "sound.js"), "utf8");
  const soundIds = [...soundJs.matchAll(/document\.getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  assert(soundIds.length >= 6, "Expected sound widget IDs in sound.js");
  soundIds.forEach((id) => {
    assert(html.includes('id="' + id + '"'), 'index.html is missing sound element id="' + id + '"');
  });

  console.log(
    "✓ HTML/JS ID bindings test passed (" +
      idMatches.length +
      " catalog IDs + " +
      soundIds.length +
      " sound IDs + " +
      adminIds.length +
      " admin IDs verified)"
  );
}

function createMockElement(tagName) {
  const listeners = {};
  const attrs = {};
  const classSet = new Set();
  const children = [];

  const el = {
    tagName: String(tagName || "div").toUpperCase(),
    children,
    dataset: {},
    style: {},
    hidden: false,
    value: "",
    _innerHTML: "",
    textContent: "",
    className: "",
    classList: {
      add: (...cls) => cls.forEach((c) => classSet.add(c)),
      remove: (...cls) => cls.forEach((c) => classSet.delete(c)),
      toggle: (c, force) => {
        if (force === true) classSet.add(c);
        else if (force === false) classSet.delete(c);
        else if (classSet.has(c)) classSet.delete(c);
        else classSet.add(c);
        return classSet.has(c);
      },
      contains: (c) => classSet.has(c),
    },
    setAttribute: (k, v) => {
      attrs[k] = String(v);
    },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    hasAttribute: (k) => k in attrs,
    querySelectorAll: () => children.slice(),
    contains: () => false,
    appendChild: (child) => {
      if (child && child.tagName === "FRAGMENT") {
        children.push(...child.children);
        child.children.length = 0;
      } else {
        children.push(child);
      }
      return child;
    },
    removeChild: (child) => {
      const idx = children.indexOf(child);
      if (idx >= 0) children.splice(idx, 1);
      return child;
    },
    addEventListener: (evt, fn) => {
      listeners[evt] = listeners[evt] || [];
      listeners[evt].push(fn);
    },
    dispatch: (evt, eventObj) => {
      (listeners[evt] || []).forEach((fn) => fn(eventObj || { target: el, preventDefault() {} }));
    },
    focus: () => {},
    select: () => {},
  };

  Object.defineProperty(el, "innerHTML", {
    get: () => el._innerHTML,
    set: (val) => {
      el._innerHTML = val;
      if (val === "") children.length = 0;
    },
  });

  return el;
}

function testAppRuntimeInVm() {
  const dataCode = fs.readFileSync(path.join(ROOT, "data/themes.js"), "utf8");
  const soundCode = fs.readFileSync(path.join(ROOT, "sound.js"), "utf8");
  const appCode = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

  const elementsById = new Map();
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    elementsById.set(m[1], createMockElement("div"));
  }
  const showcaseTriggers = [
    createMockElement("div"),
    createMockElement("div"),
    createMockElement("div"),
  ];
  showcaseTriggers[0].setAttribute("data-preview-slug", "sunda-01");
  showcaseTriggers[1].setAttribute("data-preview-slug", "psh-01");
  showcaseTriggers[2].setAttribute("data-preview-slug", "wavy-sfe-07");

  const tierButtons = [createMockElement("button"), createMockElement("button")];
  tierButtons[0].setAttribute("data-tier", "reguler");
  tierButtons[1].setAttribute("data-tier", "kilat");

  const store = {};
  const windowListeners = new Map();
  let scrolledToOpts = null;
  const context = {
    URL: URL,
    URLSearchParams: URLSearchParams,
    navigator: { clipboard: null },
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    document: {
      body: createMockElement("body"),
      getElementById: (id) => elementsById.get(id) || null,
      createElement: (tag) => createMockElement(tag),
      createDocumentFragment: () => createMockElement("fragment"),
      querySelectorAll: (sel) => {
        if (sel === "[data-preview-slug]") return showcaseTriggers;
        if (sel === "[data-tier]") return tierButtons;
        return [];
      },
      addEventListener: () => {},
      execCommand: () => true,
    },
    window: {
      location: { href: "http://127.0.0.1:4173/?sr=phono-print-tegal", search: "?sr=phono-print-tegal" },
      history: { replaceState: () => {} },
      scrollY: 0,
      scrollTo: (opts) => {
        scrolledToOpts = opts;
      },
      addEventListener: (ev, fn) => {
        if (!windowListeners.has(ev)) windowListeners.set(ev, []);
        windowListeners.get(ev).push(fn);
      },
      localStorage: {
        getItem: (k) => store[k] || null,
        setItem: (k, v) => {
          store[k] = String(v);
        },
      },
      setTimeout: setTimeout,
      clearTimeout: clearTimeout,
    },
  };
  context.window.document = context.document;

  vm.runInNewContext(dataCode, context);
  vm.runInNewContext(soundCode, context);
  vm.runInNewContext(appCode, context);
  assert(context.window.PHONO_SOUND, "PHONO_SOUND should initialize cleanly without AudioContext");

  const grid = elementsById.get("themesGrid");
  assert.strictEqual(grid.children.length, 18, "Initial catalog render should show 18 cards");

  const counter = elementsById.get("catalogCounter");
  assert.strictEqual(counter.textContent, "Menampilkan 18 dari 120 tema");

  // Filter by search "jawa"
  const searchInput = elementsById.get("searchInput");
  searchInput.value = "jawa";
  searchInput.dispatch("input", { target: searchInput });
  assert.strictEqual(grid.children.length, 1, 'Search "jawa" should show 1 theme');

  // Reset filters
  elementsById.get("resetFilterBtn").dispatch("click");
  assert.strictEqual(grid.children.length, 18, "Reset should restore 18 initial cards");

  // Category dropdown "adat"
  const categoryMenu = elementsById.get("categoryMenu");
  const adatOption = categoryMenu.children.find((li) => li.getAttribute("data-value") === "adat");
  assert(adatOption, "Category dropdown should contain 'adat' option");
  categoryMenu.dispatch("click", { target: adatOption });
  assert.strictEqual(grid.children.length, 3, 'Category "adat" should render 3 cards');

  // Toggle favorite on first card & open drawer
  elementsById.get("resetFilterBtn").dispatch("click");
  const firstCard = grid.children[0];
  const favBtn = firstCard.children[0].children[2];
  favBtn.dispatch("click");
  assert.strictEqual(elementsById.get("headerFavCount").textContent, "1");

  elementsById.get("headerFavBtn").dispatch("click");
  assert.strictEqual(elementsById.get("favoritesDrawer").hidden, false);
  assert.strictEqual(elementsById.get("favoritesList").children.length, 1);

  // Open preview modal & switch package tier
  elementsById.get("drawerCloseBtn").dispatch("click");
  showcaseTriggers[0].dispatch("click");
  assert.strictEqual(elementsById.get("previewModal").hidden, false);
  assert.strictEqual(elementsById.get("modalTitle").textContent, "Sunda-01");
  tierButtons[1].dispatch("click");
  assert(elementsById.get("modalOrderLink").href.includes("Kilat"), "Tier switch should update WA order URL");

  assert.strictEqual(elementsById.get("pricingGrid").children.length, 3, "Should render 3 pricing cards");
  assert.strictEqual(elementsById.get("printingGrid").children.length, 4, "Should render 4 printing cards");
  assert.strictEqual(elementsById.get("docsGalleryGrid").children.length, 5, "Should render 5 documentation gallery cards");

  // Open documentation production article modal, filter pills & adaptive grid classes
  const docsGrid = elementsById.get("docsGalleryGrid");
  assert(
    docsGrid.children[0].className.includes("is-wide") &&
      docsGrid.children[4].className.includes("is-wide"),
    "Adaptive layout should avoid orphan slots in final row"
  );

  const docsPills = elementsById.get("docsFilterPills");
  assert(docsPills.children.length >= 4, "Should render documentation category filter pills");
  docsPills.children[1].dispatch("click");
  assert(
    docsGrid.children.length >= 1 && docsGrid.children.length < 5,
    "Category pill should filter documentation cards"
  );
  if (docsGrid.children.length === 1) {
    assert(docsGrid.children[0].className.includes("is-wide"), "Single filtered doc card should render wide");
  }
  docsPills.children[0].dispatch("click");
  assert.strictEqual(docsGrid.children.length, 5);

  const firstDocCard = elementsById.get("docsGalleryGrid").children[0];
  firstDocCard.children[0].dispatch("click");
  assert.strictEqual(elementsById.get("docModal").hidden, false);
  assert(elementsById.get("docModalArticle").children.length >= 3, "Doc modal should render full article paragraphs");
  elementsById.get("docModalNextBtn").dispatch("click");
  assert(elementsById.get("docModalTitle").textContent.includes("Undangan Pernikahan"), "Next button should switch to 2nd doc article");
  elementsById.get("docModalCloseBtn").dispatch("click");
  assert.strictEqual(elementsById.get("docModal").hidden, true);

  // Copy store address & back-to-top scroll controls
  elementsById.get("copyAddressBtn").dispatch("click");
  assert.strictEqual(
    elementsById.get("toast").textContent,
    "Alamat gerai berhasil disalin",
    "Copy address button should show confirmation toast"
  );
  const backToTopBtn = elementsById.get("backToTopBtn");
  const scrollHandlers = windowListeners.get("scroll") || [];
  assert(scrollHandlers.length >= 1, "Back-to-top should attach scroll handler");
  context.window.scrollY = 600;
  scrollHandlers.forEach((fn) => fn());
  assert.strictEqual(backToTopBtn.hidden, false, "Back-to-top should appear after scrolling past 520px");
  context.window.scrollY = 120;
  scrollHandlers.forEach((fn) => fn());
  assert.strictEqual(backToTopBtn.hidden, true, "Back-to-top should hide near top of page");
  backToTopBtn.dispatch("click");
  assert(scrolledToOpts && scrolledToOpts.top === 0, "Clicking back-to-top should scroll to top");

  console.log("✓ Interactive runtime simulation test passed (search, filter, favorite, drawer, modal, pricing, printing, docs, utility controls)");
}

async function testHttpServer() {
  const os = require("os");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "phono-test-"));
  const tempArticles = path.join(tempDir, "articles.json");
  const tempSound = path.join(tempDir, "sound-settings.json");
  const tempAuth = path.join(tempDir, "admin-auth.json");
  const tempUploads = path.join(tempDir, "uploads");
  const tempAudio = path.join(tempDir, "audio");
  fs.copyFileSync(path.join(ROOT, "data/articles.json"), tempArticles);

  const server = createServer({
    articlesFile: tempArticles,
    soundFile: tempSound,
    authFile: tempAuth,
    uploadsDir: tempUploads,
    audioDir: tempAudio,
  });

  function dispatchRoute(urlPath, method, bodyPayload, cookieHeader) {
    return new Promise((resolve) => {
      const chunks = [];
      let statusCode = 0;
      let headers = {};
      const mockReq = {
        url: urlPath,
        method: method || "GET",
        headers: cookieHeader ? { cookie: cookieHeader } : {},
        socket: { remoteAddress: "127.0.0.1" },
        _mockBody: bodyPayload !== undefined ? JSON.stringify(bodyPayload) : undefined,
      };
      const mockRes = {
        writeHead: (code, hdrs) => {
          statusCode = code;
          headers = hdrs || {};
        },
        end: (body) => {
          if (body) chunks.push(Buffer.isBuffer(body) ? body : Buffer.from(String(body)));
          resolve({ statusCode, headers, body: Buffer.concat(chunks).toString("utf8") });
        },
      };
      server.emit("request", mockReq, mockRes);
    });
  }

  function extractCookie(res) {
    const entry = Object.entries(res.headers).find(([k]) => k.toLowerCase() === "set-cookie");
    return entry ? String(entry[1]).split(";")[0] : "";
  }

  try {
    const [htmlRes, adminHtmlRes, cssRes, adminCssRes, jsRes, soundJsRes, adminJsRes, dataRes, imgRes, apiGetRes, soundGetRes, notFoundRes, traversalRes] =
      await Promise.all([
        dispatchRoute("/"),
        dispatchRoute("/admin.html"),
        dispatchRoute("/styles.css"),
        dispatchRoute("/admin.css"),
        dispatchRoute("/app.js"),
        dispatchRoute("/sound.js"),
        dispatchRoute("/admin.js"),
        dispatchRoute("/data/themes.js"),
        dispatchRoute("/assets/docs/studio-toko.jpg"),
        dispatchRoute("/api/articles"),
        dispatchRoute("/api/sound-settings"),
        dispatchRoute("/missing.txt"),
        dispatchRoute("/../secret.txt"),
      ]);

    assert.strictEqual(htmlRes.statusCode, 200);
    assert.strictEqual(adminHtmlRes.statusCode, 200);
    assert.strictEqual(cssRes.statusCode, 200);
    assert.strictEqual(adminCssRes.statusCode, 200);
    assert.strictEqual(jsRes.statusCode, 200);
    assert.strictEqual(soundJsRes.statusCode, 200);
    assert.strictEqual(adminJsRes.statusCode, 200);
    assert.strictEqual(dataRes.statusCode, 200);
    assert.strictEqual(imgRes.statusCode, 200);
    assert.strictEqual(apiGetRes.statusCode, 200);
    assert.strictEqual(soundGetRes.statusCode, 200);
    assert.strictEqual(notFoundRes.statusCode, 404);
    assert.strictEqual(traversalRes.statusCode, 403);
    assert(headersHas(htmlRes.headers, "content-type", "text/html"));
    assert(headersHas(cssRes.headers, "content-type", "text/css"));
    assert(headersHas(imgRes.headers, "content-type", "image/jpeg"));
    assert(htmlRes.body.includes("PHONO PRINT TEGAL"));

    const initialAllArticles = JSON.parse(fs.readFileSync(tempArticles, "utf8"));
    const initialPublishedCount = initialAllArticles.filter((a) => a.status !== "draft").length;
    const articlesData = JSON.parse(apiGetRes.body);
    assert(initialPublishedCount >= 5, "Should have at least 5 published articles");
    assert.strictEqual(
      articlesData.articles.length,
      initialPublishedCount,
      "GET /api/articles should return all initial published articles"
    );

    // 1. Auth status before setup & unauthenticated write guard
    const statusBefore = JSON.parse((await dispatchRoute("/api/auth/status")).body);
    assert.strictEqual(statusBefore.initialized, false);
    assert.strictEqual(statusBefore.authenticated, false);

    const unauthCreate = await dispatchRoute("/api/articles", "POST", {
      title: "Unauthorized",
      desc: "Should fail",
    });
    assert.strictEqual(unauthCreate.statusCode, 401, "Unauthenticated POST /api/articles must return 401");

    // 2. First-time setup & duplicate setup block
    const setupRes = await dispatchRoute("/api/auth/setup", "POST", {
      username: "admin_tegal",
      password: "PasswordKuat123",
    });
    assert.strictEqual(setupRes.statusCode, 201);
    const setupCookie = extractCookie(setupRes);
    assert(setupCookie.startsWith("phono_admin_sid="), "Setup must return HttpOnly session cookie");

    const dupSetup = await dispatchRoute("/api/auth/setup", "POST", {
      username: "attacker",
      password: "PasswordKuat123",
    });
    assert.strictEqual(dupSetup.statusCode, 403, "Duplicate setup must be blocked");

    // 3. Logout revokes session
    const logoutRes = await dispatchRoute("/api/auth/logout", "POST", {}, setupCookie);
    assert.strictEqual(logoutRes.statusCode, 200);
    const afterLogoutCreate = await dispatchRoute(
      "/api/articles",
      "POST",
      { title: "Revoked", desc: "Should fail" },
      setupCookie
    );
    assert.strictEqual(afterLogoutCreate.statusCode, 401, "Old session cookie must fail after logout");

    // 4. Wrong password & login
    const badLogin = await dispatchRoute("/api/auth/login", "POST", {
      username: "admin_tegal",
      password: "WrongPassword",
    });
    assert.strictEqual(badLogin.statusCode, 401);

    const loginRes = await dispatchRoute("/api/auth/login", "POST", {
      username: "admin_tegal",
      password: "PasswordKuat123",
    });
    assert.strictEqual(loginRes.statusCode, 200);
    const adminCookie = extractCookie(loginRes);
    assert(adminCookie.startsWith("phono_admin_sid="));

    // 5. Authenticated CRUD + draft visibility + upload
    const createRes = await dispatchRoute(
      "/api/articles",
      "POST",
      {
        title: "Test Packaging UMKM",
        category: "Kemasan Produk (Packaging)",
        desc: "Uji coba artikel admin fleksibel.",
        article: "Paragraf 1.\n\nParagraf 2.",
        specs: "Art Carton, Custom",
        status: "draft",
      },
      adminCookie
    );
    assert.strictEqual(createRes.statusCode, 201);
    const createdId = JSON.parse(createRes.body).article.id;

    // Public GET hides draft, Admin GET sees draft
    const publicList = JSON.parse((await dispatchRoute("/api/articles")).body).articles;
    const adminList = JSON.parse((await dispatchRoute("/api/articles", "GET", undefined, adminCookie)).body).articles;
    assert.strictEqual(publicList.length, initialPublishedCount, "Public GET must hide draft articles");
    assert.strictEqual(adminList.length, initialAllArticles.length + 1, "Admin GET must include draft articles");

    const updateRes = await dispatchRoute(
      "/api/articles/" + createdId,
      "PUT",
      {
        title: "Test Packaging UMKM Updated",
        category: "Kemasan Produk (Packaging)",
        desc: "Deskripsi diperbarui.",
        article: "Paragraf diperbarui.",
        status: "published",
      },
      adminCookie
    );
    assert.strictEqual(updateRes.statusCode, 200);

    const deleteRes = await dispatchRoute("/api/articles/" + createdId, "DELETE", undefined, adminCookie);
    assert.strictEqual(deleteRes.statusCode, 200);

    const tinyPngBase64 =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+1N8AAAAASUVORK5CYII=";
    const uploadRes = await dispatchRoute(
      "/api/upload",
      "POST",
      { filename: "test-pixel.png", dataUrl: tinyPngBase64 },
      adminCookie
    );
    assert.strictEqual(uploadRes.statusCode, 201);

    const unauthUploadsList = await dispatchRoute("/api/uploads");
    assert.strictEqual(unauthUploadsList.statusCode, 401, "GET /api/uploads must require auth");

    const uploadsListRes = await dispatchRoute("/api/uploads", "GET", undefined, adminCookie);
    assert.strictEqual(uploadsListRes.statusCode, 200);
    const uploadsPayload = JSON.parse(uploadsListRes.body);
    assert(Array.isArray(uploadsPayload.uploads) && uploadsPayload.uploads.length >= 1);
    assert(Array.isArray(uploadsPayload.docs) && uploadsPayload.docs.length === 5);

    // Sound settings & custom audio upload protection
    const unauthSoundPut = await dispatchRoute("/api/sound-settings", "PUT", { mode: "jawa" });
    assert.strictEqual(unauthSoundPut.statusCode, 401, "PUT /api/sound-settings must require auth");

    const tinyAudioBase64 = "data:audio/mpeg;base64,//uQxAAAAANIAAAAAExBTUUzLjEwMA==";
    const unauthAudioUpload = await dispatchRoute("/api/upload-audio", "POST", {
      filename: "wedding.mp3",
      dataUrl: tinyAudioBase64,
    });
    assert.strictEqual(unauthAudioUpload.statusCode, 401);

    const audioUploadRes = await dispatchRoute(
      "/api/upload-audio",
      "POST",
      { filename: "wedding.mp3", dataUrl: tinyAudioBase64 },
      adminCookie
    );
    assert.strictEqual(audioUploadRes.statusCode, 201);
    const uploadedAudioUrl = JSON.parse(audioUploadRes.body).audioUrl;

    const soundSaveRes = await dispatchRoute(
      "/api/sound-settings",
      "PUT",
      { mode: "jawa", customAudioUrl: uploadedAudioUrl, volume: 0.65, sfxEnabled: true },
      adminCookie
    );
    assert.strictEqual(soundSaveRes.statusCode, 200);
    assert.strictEqual(JSON.parse(soundSaveRes.body).settings.mode, "jawa");

    // 6. Change password invalidates current cookie & logs in with new password
    const changePassRes = await dispatchRoute(
      "/api/auth/password",
      "POST",
      {
        currentPassword: "PasswordKuat123",
        newUsername: "admin_utama",
        newPassword: "NewPassword456",
      },
      adminCookie
    );
    assert.strictEqual(changePassRes.statusCode, 200);
    const rotatedCookie = extractCookie(changePassRes);
    assert(rotatedCookie && rotatedCookie !== adminCookie, "Password change must rotate session cookie");

    const staleSessionAttempt = await dispatchRoute(
      "/api/auth/status",
      "GET",
      undefined,
      adminCookie
    );
    assert.strictEqual(JSON.parse(staleSessionAttempt.body).authenticated, false);

    const freshLogin = await dispatchRoute("/api/auth/login", "POST", {
      username: "admin_utama",
      password: "NewPassword456",
    });
    assert.strictEqual(freshLogin.statusCode, 200);

    console.log("✓ Static HTTP server, Admin Auth (setup/login/logout/password), CMS CRUD & upload tests passed");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function headersHas(headers, key, expectedSubstr) {
  const entry = Object.entries(headers).find(([k]) => k.toLowerCase() === key.toLowerCase());
  return Boolean(entry && String(entry[1]).includes(expectedSubstr));
}

function testStaticBuildBundle() {
  const os = require("os");
  const { buildStaticSite } = require("../scripts/build-static");
  const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  assert.strictEqual(vercelConfig.framework, null);
  assert.strictEqual(vercelConfig.outputDirectory, "_site");
  assert.strictEqual(vercelConfig.buildCommand, "node scripts/build-static.js");
  assert(
    Array.isArray(vercelConfig.rewrites) &&
      vercelConfig.rewrites.some(
        (r) => r.source === "/api/:path*" && r.destination === "/api/index?route=:path*"
      ),
    "vercel.json should rewrite /api/:path* to /api/index?route=:path*"
  );

  const apiEntry = require("../api/index");
  assert.strictEqual(typeof apiEntry, "function", "api/index.js should export a serverless handler function");

  const tempSite = fs.mkdtempSync(path.join(os.tmpdir(), "phono-site-"));
  try {
    buildStaticSite(tempSite);
    assert(fs.existsSync(path.join(tempSite, "index.html")), "Bundle missing index.html");
    assert(fs.existsSync(path.join(tempSite, "app.js")), "Bundle missing app.js");
    assert(fs.existsSync(path.join(tempSite, "sound.js")), "Bundle missing sound.js");
    assert(fs.existsSync(path.join(tempSite, "admin.html")), "Bundle missing admin.html");
    assert(fs.existsSync(path.join(tempSite, "admin.js")), "Bundle missing admin.js");
    assert(fs.existsSync(path.join(tempSite, "data", "articles.json")), "Bundle missing articles.json");
    assert(fs.existsSync(path.join(tempSite, "data", "sound-settings.json")), "Bundle missing sound-settings.json");
    assert(fs.existsSync(path.join(tempSite, "data", "themes.js")), "Bundle missing themes.js");
    assert(fs.existsSync(path.join(tempSite, "assets", "docs", "studio-toko.jpg")), "Bundle missing studio-toko.jpg");
    assert(!fs.existsSync(path.join(tempSite, "data", "admin-auth.json")), "Bundle must NEVER include admin-auth.json");
    assert(!fs.existsSync(path.join(tempSite, "server.js")), "Bundle must not include server.js");
    assert(!fs.existsSync(path.join(tempSite, "api")), "Bundle must not copy api/ as static files");
    assert(!fs.existsSync(path.join(tempSite, "lib")), "Bundle must not copy lib/ as static files");
    console.log("✓ Vercel static bundle & security exclusion test passed");
  } finally {
    fs.rmSync(tempSite, { recursive: true, force: true });
  }
}

async function testCloudApiHandler() {
  const { createCloudApiHandler } = require("../lib/cloud-api");

  function invoke(handler, reqUrl, method, bodyObj, cookieHeader) {
    return new Promise((resolve) => {
      const headers = { host: "phonoprinttegal.vercel.app", "x-forwarded-proto": "https" };
      if (cookieHeader) headers.cookie = cookieHeader;
      let statusCode = 0;
      let respHeaders = {};
      const chunks = [];
      const req = {
        url: reqUrl,
        method: method,
        headers: headers,
        body: bodyObj,
      };
      const res = {
        writeHead: (code, h) => {
          statusCode = code;
          respHeaders = h || {};
        },
        end: (buf) => {
          if (buf) chunks.push(Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf)));
          resolve({
            statusCode: statusCode,
            headers: respHeaders,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        },
      };
      handler(req, res);
    });
  }

  // 1) Default unconfigured Vercel deployment (zero env vars -> no 500, clean GitHub mode signal)
  const unconfigured = createCloudApiHandler({ env: {} });
  const statusUnconf = await invoke(unconfigured, "/api/index?route=auth/status", "GET");
  assert.strictEqual(statusUnconf.statusCode, 200);
  const unconfData = JSON.parse(statusUnconf.body);
  assert.strictEqual(unconfData.runtime, "vercel");
  assert.strictEqual(unconfData.cloudAuthConfigured, false);
  assert.strictEqual(unconfData.authenticated, false);

  const pubArticles = await invoke(unconfigured, "/api/index?route=articles", "GET");
  assert.strictEqual(pubArticles.statusCode, 200);
  assert(JSON.parse(pubArticles.body).articles.length >= 5);

  const blockedMut = await invoke(unconfigured, "/api/index?route=articles", "POST", {
    title: "Blocked",
    desc: "No auth",
  });
  assert.strictEqual(blockedMut.statusCode, 401);

  // 2) Configured Vercel Cloud API with mocked GitHub Contents API
  const ghFiles = {
    "data/articles.json": {
      sha: "sha-init-articles",
      text: fs.readFileSync(path.join(ROOT, "data", "articles.json"), "utf8"),
    },
    "data/sound-settings.json": {
      sha: "sha-init-sound",
      text: fs.readFileSync(path.join(ROOT, "data", "sound-settings.json"), "utf8"),
    },
  };
  let commitSeq = 1;
  async function mockGhFetch(url, init) {
    const reqMethod = (init && init.method) || "GET";
    const match = /\/contents\/([^?]+)/.exec(String(url));
    if (!match) {
      return { ok: true, status: 200, json: async () => ({ permissions: { push: true } }) };
    }
    const repoPath = decodeURIComponent(match[1]);
    if (reqMethod === "GET") {
      const item = ghFiles[repoPath];
      if (!item) return { ok: false, status: 404, json: async () => ({ message: "Not Found" }) };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sha: item.sha,
          content: Buffer.from(item.text, "utf8").toString("base64"),
        }),
      };
    }
    if (reqMethod === "PUT") {
      const payload = JSON.parse(init.body);
      commitSeq += 1;
      const newSha = "sha-" + commitSeq;
      ghFiles[repoPath] = {
        sha: newSha,
        text: Buffer.from(payload.content, "base64").toString("utf8"),
      };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          content: { sha: newSha },
          commit: { html_url: "https://github.com/bintangnusantara388/phonoprinttegal/commit/" + commitSeq },
        }),
      };
    }
    return { ok: false, status: 500, json: async () => ({}) };
  }

  const configured = createCloudApiHandler({
    env: {
      ADMIN_USERNAME: "owner",
      ADMIN_PASSWORD: "CloudPassword123",
      GITHUB_TOKEN: "ghp_mock_token",
      SESSION_SECRET: "mock-secret-key",
    },
    fetchFn: mockGhFetch,
  });

  const badLogin = await invoke(configured, "/api/index?route=auth/login", "POST", {
    username: "owner",
    password: "wrong",
  });
  assert.strictEqual(badLogin.statusCode, 401);

  const okLogin = await invoke(configured, "/api/index?route=auth/login", "POST", {
    username: "owner",
    password: "CloudPassword123",
  });
  assert.strictEqual(okLogin.statusCode, 200);
  const setCookie = okLogin.headers["Set-Cookie"] || "";
  assert(setCookie.includes("HttpOnly") && setCookie.includes("Secure"));
  const cookiePair = setCookie.split(";")[0];

  const authCheck = await invoke(configured, "/api/index?route=auth/status", "GET", undefined, cookiePair);
  assert.strictEqual(authCheck.statusCode, 200);
  assert.strictEqual(JSON.parse(authCheck.body).authenticated, true);

  const createArt = await invoke(
    configured,
    "/api/index?route=articles",
    "POST",
    { title: "Banner Lipat Toko", desc: "Media promosi cetak", category: "Media Promosi" },
    cookiePair
  );
  assert.strictEqual(createArt.statusCode, 201);
  assert(JSON.parse(createArt.body).commitUrl.includes("github.com"));

  const saveSound = await invoke(
    configured,
    "/api/index?route=sound-settings",
    "PUT",
    { mode: "jawa", volume: 0.6, sfxEnabled: true },
    cookiePair
  );
  assert.strictEqual(saveSound.statusCode, 200);
  assert.strictEqual(JSON.parse(saveSound.body).settings.mode, "jawa");

  // 3) Username + Password configured on Vercel without GITHUB_TOKEN yet
  const authOnlyHandler = createCloudApiHandler({
    env: {
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "PassOnly123",
      SESSION_SECRET: "auth-only-secret",
    },
  });
  const statusAuthOnly = await invoke(authOnlyHandler, "/api/index?route=auth/status", "GET");
  assert.strictEqual(JSON.parse(statusAuthOnly.body).cloudAuthConfigured, true);
  assert.strictEqual(JSON.parse(statusAuthOnly.body).githubConfigured, false);

  const loginAuthOnly = await invoke(authOnlyHandler, "/api/index?route=auth/login", "POST", {
    username: "admin",
    password: "PassOnly123",
  });
  assert.strictEqual(loginAuthOnly.statusCode, 200);
  const authOnlyCookie = (loginAuthOnly.headers["Set-Cookie"] || "").split(";")[0];

  const uploadsAuthOnly = await invoke(
    authOnlyHandler,
    "/api/index?route=uploads",
    "GET",
    undefined,
    authOnlyCookie
  );
  assert.strictEqual(uploadsAuthOnly.statusCode, 200);

  const missingGhSave = await invoke(
    authOnlyHandler,
    "/api/index?route=articles",
    "POST",
    { title: "Test", desc: "Desc" },
    authOnlyCookie
  );
  assert.strictEqual(missingGhSave.statusCode, 503);
  assert.strictEqual(JSON.parse(missingGhSave.body).code, "GITHUB_NOT_CONFIGURED");

  console.log("✓ Vercel Cloud API handler & GitHub mock sync tests passed");
}

(async function main() {
  testCatalogIntegrity();
  testHtmlDomBindings();
  testAppRuntimeInVm();
  await testHttpServer();
  testStaticBuildBundle();
  await testCloudApiHandler();
  console.log("ALL VERIFICATION CHECKS PASSED");
})();
