const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const core = require("./cms-core");
const ghLib = require("./github-store");

const ROOT_DIR = path.resolve(__dirname, "..");
const MAX_JSON_BYTES = 1024 * 1024;
const MAX_CLOUD_BINARY_BYTES = 3 * 1024 * 1024;

function sendJson(res, statusCode, payload, extraHeaders) {
  const headers = Object.assign(
    {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
    extraHeaders || {}
  );
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(payload));
}

function readLocalFallbackJson(relPath, defaultValue) {
  try {
    const raw = fs.readFileSync(path.join(ROOT_DIR, relPath), "utf8");
    const parsed = JSON.parse(raw);
    return parsed || defaultValue;
  } catch (_err) {
    return defaultValue;
  }
}

function readRawBody(req, maxBytes) {
  return new Promise(function (resolve, reject) {
    if (req.body !== undefined) {
      if (Buffer.isBuffer(req.body)) {
        if (req.body.length > maxBytes) {
          reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
          return;
        }
        resolve(req.body.toString("utf8"));
        return;
      }
      if (typeof req.body === "string") {
        if (Buffer.byteLength(req.body, "utf8") > maxBytes) {
          reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
          return;
        }
        resolve(req.body);
        return;
      }
      resolve(req.body);
      return;
    }

    if (typeof req._mockBody === "string") {
      if (Buffer.byteLength(req._mockBody, "utf8") > maxBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        return;
      }
      resolve(req._mockBody);
      return;
    }

    if (typeof req.on !== "function") {
      resolve("{}");
      return;
    }

    const chunks = [];
    let size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        if (typeof req.destroy === "function") req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

async function readJsonPayload(req, maxBytes) {
  const raw = await readRawBody(req, maxBytes);
  if (raw && typeof raw === "object" && !Buffer.isBuffer(raw)) {
    return raw;
  }
  const text = String(raw || "").trim();
  return text ? JSON.parse(text) : {};
}

function createCloudApiHandler(options) {
  const opts = options || {};
  const loginAttempts = new Map();

  function getEnvConfig() {
    const env = opts.env || process.env;
    const adminUsername = String(env.ADMIN_USERNAME || "admin").trim() || "admin";
    const adminPasswordSecret = String(env.ADMIN_PASSWORD_HASH || env.ADMIN_PASSWORD || "");
    const githubToken = String(env.GITHUB_TOKEN || "").trim();
    const githubRepo = String(env.GITHUB_REPO || ghLib.DEFAULT_REPO).trim() || ghLib.DEFAULT_REPO;
    const githubBranch = String(env.GITHUB_BRANCH || ghLib.DEFAULT_BRANCH).trim() || ghLib.DEFAULT_BRANCH;
    const cloudAuthConfigured = Boolean(adminPasswordSecret);
    const explicitSecret = String(env.SESSION_SECRET || "").trim();
    const sessionSecret =
      explicitSecret ||
      (cloudAuthConfigured
        ? crypto
            .createHash("sha256")
            .update(
              "phono:" + adminUsername + ":" + adminPasswordSecret + ":" + githubToken,
              "utf8"
            )
            .digest("hex")
        : "");

    return {
      adminUsername: adminUsername,
      adminPasswordSecret: adminPasswordSecret,
      githubToken: githubToken,
      githubRepo: githubRepo,
      githubBranch: githubBranch,
      cloudAuthConfigured: cloudAuthConfigured,
      sessionSecret: sessionSecret,
    };
  }

  function isRateLimited(clientKey) {
    const now = Date.now();
    const recent = (loginAttempts.get(clientKey) || []).filter(function (ts) {
      return now - ts < 60 * 1000;
    });
    loginAttempts.set(clientKey, recent);
    return recent.length >= 5;
  }

  function recordFailedLogin(clientKey) {
    const now = Date.now();
    const recent = (loginAttempts.get(clientKey) || []).filter(function (ts) {
      return now - ts < 60 * 1000;
    });
    recent.push(now);
    loginAttempts.set(clientKey, recent);
  }

  return async function handleCloudApi(req, res) {
    const method = String(req.method || "GET").toUpperCase();
    const cfg = getEnvConfig();
    const store = cfg.githubToken
      ? ghLib.createGitHubStore({
          token: cfg.githubToken,
          repo: cfg.githubRepo,
          branch: cfg.githubBranch,
          fetchFn: opts.fetchFn,
        })
      : null;

    const hostHeader = (req.headers && req.headers.host) || "localhost";
    const parsedUrl = new URL(req.url || "/", "http://" + hostHeader);
    const routeParam = parsedUrl.searchParams.get("route");
    const pathname = routeParam
      ? "/api/" + String(routeParam).replace(/^\/+/, "")
      : parsedUrl.pathname;

    const isSecureReq = Boolean(
      req.headers &&
        (req.headers["x-forwarded-proto"] === "https" ||
          String(hostHeader).indexOf("vercel.app") !== -1)
    );
    const cookies = core.parseCookies(req.headers && req.headers.cookie);
    const session = cfg.sessionSecret
      ? core.verifyStatelessToken(cookies[core.SESSION_COOKIE_NAME], cfg.sessionSecret)
      : null;

    const clientKey =
      (req.headers && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) ||
      (req.socket && req.socket.remoteAddress) ||
      "cloud";

    try {
      if (pathname === "/api/auth/status" && method === "GET") {
        return sendJson(res, 200, {
          runtime: "vercel",
          cloudAuthConfigured: cfg.cloudAuthConfigured,
          githubConfigured: Boolean(cfg.githubToken),
          githubRepo: cfg.githubRepo,
          githubBranch: cfg.githubBranch,
          initialized: cfg.cloudAuthConfigured,
          authenticated: Boolean(session),
          username: session ? session.username : null,
        });
      }

      if (pathname === "/api/auth/setup" && method === "POST") {
        return sendJson(res, 403, {
          error:
            "Mode Cloud menggunakan Token GitHub atau Environment Variables Vercel (ADMIN_USERNAME, ADMIN_PASSWORD, GITHUB_TOKEN).",
        });
      }

      if (pathname === "/api/auth/login" && method === "POST") {
        if (!cfg.cloudAuthConfigured) {
          return sendJson(res, 409, {
            error:
              "ADMIN_USERNAME dan ADMIN_PASSWORD belum diatur di Environment Variables Vercel.",
          });
        }
        if (isRateLimited(clientKey)) {
          return sendJson(res, 429, {
            error: "Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.",
          });
        }
        const payload = await readJsonPayload(req, MAX_JSON_BYTES);
        const username = String(payload.username || "").trim();
        const password = String(payload.password || "");
        if (
          username !== cfg.adminUsername ||
          !core.verifySecretPassword(password, cfg.adminPasswordSecret)
        ) {
          recordFailedLogin(clientKey);
          return sendJson(res, 401, { error: "Username atau password tidak sesuai." });
        }
        loginAttempts.delete(clientKey);
        const token = core.signStatelessToken(
          { username: cfg.adminUsername, exp: Date.now() + core.SESSION_TTL_MS },
          cfg.sessionSecret
        );
        return sendJson(
          res,
          200,
          { authenticated: true, username: cfg.adminUsername },
          {
            "Set-Cookie": core.buildSessionCookie(
              token,
              Math.floor(core.SESSION_TTL_MS / 1000),
              { secure: isSecureReq }
            ),
          }
        );
      }

      if (pathname === "/api/auth/logout" && method === "POST") {
        return sendJson(
          res,
          200,
          { authenticated: false },
          { "Set-Cookie": core.buildSessionCookie("", 0, { secure: isSecureReq }) }
        );
      }

      if (pathname === "/api/auth/password" && method === "POST") {
        return sendJson(res, 400, {
          error: "Ubah password cloud dilakukan di Dashboard Vercel → Environment Variables.",
        });
      }

      if (pathname === "/api/articles" && method === "GET") {
        let articles = [];
        if (store) {
          const remote = await store.getFile("data/articles.json").catch(function () {
            return null;
          });
          if (remote && remote.text) {
            const parsed = JSON.parse(remote.text);
            if (Array.isArray(parsed)) articles = parsed;
          }
        }
        if (!articles.length) {
          const fallback = readLocalFallbackJson("data/articles.json", []);
          articles = Array.isArray(fallback) ? fallback : [];
        }
        return sendJson(res, 200, {
          articles: session ? articles : core.filterPublishedArticles(articles),
        });
      }

      if (pathname === "/api/sound-settings" && method === "GET") {
        let settings = null;
        if (store) {
          const remote = await store.getFile("data/sound-settings.json").catch(function () {
            return null;
          });
          if (remote && remote.text) {
            settings = Object.assign({}, core.DEFAULT_SOUND_SETTINGS, JSON.parse(remote.text));
          }
        }
        if (!settings) {
          settings = Object.assign(
            {},
            core.DEFAULT_SOUND_SETTINGS,
            readLocalFallbackJson("data/sound-settings.json", {})
          );
        }
        return sendJson(res, 200, { settings: settings });
      }

      if (!session) {
        return sendJson(res, 401, {
          error: "Sesi admin cloud tidak aktif. Silakan login kembali.",
        });
      }

      if (!store) {
        if (pathname === "/api/uploads" && method === "GET") {
          return sendJson(res, 200, {
            uploads: [],
            docs: [
              "assets/docs/studio-toko.jpg",
              "assets/docs/undangan-cetak.jpg",
              "assets/docs/lanyard-idcard.jpg",
              "assets/docs/souvenir-ganci.jpg",
              "assets/docs/kipas-promosi.jpg",
            ],
          });
        }
        return sendJson(res, 503, {
          code: "GITHUB_NOT_CONFIGURED",
          error:
            "GITHUB_TOKEN belum ditambahkan di Environment Variables Vercel. Tambahkan GITHUB_TOKEN agar perubahan tersimpan otomatis ke website.",
        });
      }

      if (pathname === "/api/sound-settings" && method === "PUT") {
        const payload = await readJsonPayload(req, MAX_JSON_BYTES);
        const saved = core.normalizeSoundSettings(payload);
        const result = await store.mutateJsonFile(
          "data/sound-settings.json",
          core.DEFAULT_SOUND_SETTINGS,
          function () {
            return saved;
          },
          "Update sound settings via Admin CMS"
        );
        return sendJson(res, 200, { settings: result.value, commitUrl: result.commitUrl });
      }

      if (pathname === "/api/upload-audio" && method === "POST") {
        const payload = await readJsonPayload(req, MAX_CLOUD_BINARY_BYTES + 1024 * 1024);
        const dataUrl = String(payload.dataUrl || "");
        const match = /^data:(audio\/(?:mpeg|mp3|wav|x-wav|ogg|mp4|x-m4a));base64,([A-Za-z0-9+/=]+)$/i.exec(
          dataUrl
        );
        if (!match) {
          return sendJson(res, 400, {
            error: "Format audio harus MP3, WAV, OGG, atau M4A valid.",
          });
        }
        const mime = match[1].toLowerCase();
        const ext = core.EXT_BY_AUDIO_MIME[mime] || ".mp3";
        const buffer = Buffer.from(match[2], "base64");
        if (buffer.length === 0 || buffer.length > MAX_CLOUD_BINARY_BYTES) {
          return sendJson(res, 413, {
            error: "Ukuran unggahan audio via API Vercel maksimal 3 MB (atau pakai login Token GitHub untuk hingga 12 MB).",
          });
        }
        const baseName = core.sanitizeSlug(
          path.parse(String(payload.filename || "musik")).name,
          "musik"
        );
        const fileName = Date.now() + "-" + baseName + ext;
        const repoPath = "assets/audio/" + fileName;
        const saved = await store.putFile(repoPath, buffer, "Upload audio " + fileName);
        return sendJson(res, 201, {
          audioUrl: repoPath,
          title: path.parse(String(payload.filename || "Musik Latar")).name,
          commitUrl: saved.commitUrl,
        });
      }

      if (pathname === "/api/articles" && method === "POST") {
        const payload = await readJsonPayload(req, MAX_JSON_BYTES);
        let createdArticle = null;
        const result = await store.mutateJsonFile(
          "data/articles.json",
          [],
          function (articles) {
            const list = Array.isArray(articles) ? articles.slice() : [];
            let candidateId = core.sanitizeSlug(
              payload.id || payload.title,
              "artikel-" + Date.now()
            );
            if (list.some((a) => a.id === candidateId)) {
              candidateId = candidateId + "-" + String(Date.now()).slice(-4);
            }
            createdArticle = core.normalizeArticle(payload, candidateId);
            if (payload.position === "bottom") list.push(createdArticle);
            else list.unshift(createdArticle);
            return list;
          },
          "Create article: " + String(payload.title || "Artikel baru")
        );
        return sendJson(res, 201, {
          article: createdArticle,
          articles: result.value,
          commitUrl: result.commitUrl,
        });
      }

      if (pathname === "/api/articles" && method === "PUT") {
        const payload = await readJsonPayload(req, MAX_JSON_BYTES);
        if (!Array.isArray(payload.articles)) {
          return sendJson(res, 400, { error: "Field articles harus berupa array." });
        }
        const normalized = payload.articles.map((item) => core.normalizeArticle(item, item.id));
        const result = await store.mutateJsonFile(
          "data/articles.json",
          [],
          function () {
            return normalized;
          },
          "Update articles list via Admin CMS"
        );
        return sendJson(res, 200, { articles: result.value, commitUrl: result.commitUrl });
      }

      if (pathname.startsWith("/api/articles/")) {
        const id = decodeURIComponent(pathname.slice("/api/articles/".length));
        if (method === "PUT") {
          const payload = await readJsonPayload(req, MAX_JSON_BYTES);
          let updatedArticle = null;
          const result = await store.mutateJsonFile(
            "data/articles.json",
            [],
            function (articles) {
              const list = Array.isArray(articles) ? articles.slice() : [];
              const idx = list.findIndex((a) => a.id === id);
              if (idx === -1) {
                throw Object.assign(new Error("Artikel tidak ditemukan."), { statusCode: 404 });
              }
              updatedArticle = core.normalizeArticle(payload, id);
              list[idx] = updatedArticle;
              return list;
            },
            "Update article: " + id
          );
          return sendJson(res, 200, {
            article: updatedArticle,
            articles: result.value,
            commitUrl: result.commitUrl,
          });
        }
        if (method === "DELETE") {
          let removedArticle = null;
          const result = await store.mutateJsonFile(
            "data/articles.json",
            [],
            function (articles) {
              const list = Array.isArray(articles) ? articles.slice() : [];
              const idx = list.findIndex((a) => a.id === id);
              if (idx === -1) {
                throw Object.assign(new Error("Artikel tidak ditemukan."), { statusCode: 404 });
              }
              removedArticle = list.splice(idx, 1)[0];
              return list;
            },
            "Delete article: " + id
          );
          return sendJson(res, 200, {
            removed: removedArticle,
            articles: result.value,
            commitUrl: result.commitUrl,
          });
        }
      }

      if (pathname === "/api/uploads" && method === "GET") {
        const [uploads, docs] = await Promise.all([
          store.listImageDir("assets/uploads"),
          store.listImageDir("assets/docs"),
        ]);
        return sendJson(res, 200, {
          uploads: uploads.map((f) => f.url),
          docs: docs.map((f) => f.url),
        });
      }

      if (pathname === "/api/upload" && method === "POST") {
        const payload = await readJsonPayload(req, MAX_CLOUD_BINARY_BYTES + 1024 * 1024);
        const dataUrl = String(payload.dataUrl || "");
        const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(
          dataUrl
        );
        if (!match) {
          return sendJson(res, 400, {
            error: "Format gambar harus JPG, PNG, atau WebP valid.",
          });
        }
        const mime = match[1].toLowerCase();
        const ext = core.EXT_BY_IMAGE_MIME[mime];
        const buffer = Buffer.from(match[2], "base64");
        if (buffer.length === 0 || buffer.length > MAX_CLOUD_BINARY_BYTES) {
          return sendJson(res, 413, {
            error: "Ukuran gambar maksimal 3 MB untuk mode API Vercel.",
          });
        }
        const baseName = core.sanitizeSlug(
          path.parse(String(payload.filename || "foto")).name,
          "foto"
        );
        const fileName = Date.now() + "-" + baseName + ext;
        const repoPath = "assets/uploads/" + fileName;
        const saved = await store.putFile(repoPath, buffer, "Upload photo " + fileName);
        return sendJson(res, 201, { imageUrl: repoPath, commitUrl: saved.commitUrl });
      }

      return sendJson(res, 404, { error: "API endpoint tidak ditemukan." });
    } catch (err) {
      const code = err.statusCode || (err instanceof SyntaxError ? 400 : 500);
      return sendJson(res, code, { error: err.message || "Terjadi kesalahan server cloud." });
    }
  };
}

module.exports = {
  createCloudApiHandler: createCloudApiHandler,
};
