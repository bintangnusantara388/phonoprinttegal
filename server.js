const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 4173;
const ROOT_DIR = __dirname;
const ARTICLES_FILE = path.join(ROOT_DIR, "data", "articles.json");
const SOUND_FILE = path.join(ROOT_DIR, "data", "sound-settings.json");
const AUTH_FILE = path.join(ROOT_DIR, "data", "admin-auth.json");
const UPLOADS_DIR = path.join(ROOT_DIR, "assets", "uploads");
const AUDIO_DIR = path.join(ROOT_DIR, "assets", "audio");
const MAX_JSON_BYTES = 1024 * 1024;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_AUDIO_BYTES = 12 * 1024 * 1024;
const SESSION_COOKIE_NAME = "phono_admin_sid";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
};

const EXT_BY_IMAGE_MIME = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const EXT_BY_AUDIO_MIME = {
  "audio/mpeg": ".mp3",
  "audio/mp3": ".mp3",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
  "audio/x-m4a": ".m4a",
};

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

function parseCookies(cookieHeader) {
  const map = {};
  String(cookieHeader || "")
    .split(";")
    .forEach(function (pair) {
      const idx = pair.indexOf("=");
      if (idx === -1) return;
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      if (key) {
        try {
          map[key] = decodeURIComponent(val);
        } catch (_err) {
          map[key] = val;
        }
      }
    });
  return map;
}

function buildSessionCookie(token, maxAgeSeconds) {
  const parts = [
    SESSION_COOKIE_NAME + "=" + encodeURIComponent(token || ""),
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=" + String(maxAgeSeconds),
  ];
  return parts.join("; ");
}

function hashPassword(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return { salt: salt, hash: hash };
}

function verifyPassword(password, authRecord) {
  if (!authRecord || !authRecord.salt || !authRecord.hash) return false;
  const candidate = crypto.scryptSync(String(password), authRecord.salt, 64);
  const expected = Buffer.from(authRecord.hash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function createAuthStore(authFilePath) {
  const sessions = new Map();
  const loginAttempts = new Map();

  function readAuthRecord() {
    try {
      const raw = fs.readFileSync(authFilePath, "utf8");
      const parsed = JSON.parse(raw);
      return parsed && parsed.username && parsed.hash ? parsed : null;
    } catch (err) {
      if (err.code === "ENOENT") return null;
      throw err;
    }
  }

  function writeAuthRecord(username, password) {
    const cleanUser = String(username || "").trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUser)) {
      throw Object.assign(
        new Error("Username harus 3–32 karakter (huruf, angka, titik, atau underscore)."),
        { statusCode: 400 }
      );
    }
    if (String(password || "").length < 6) {
      throw Object.assign(new Error("Password minimal 6 karakter."), { statusCode: 400 });
    }
    const { salt, hash } = hashPassword(password);
    const record = {
      username: cleanUser,
      salt: salt,
      hash: hash,
      updatedAt: new Date().toISOString(),
    };
    fs.mkdirSync(path.dirname(authFilePath), { recursive: true });
    fs.writeFileSync(authFilePath, JSON.stringify(record, null, 2) + "\n", "utf8");
    return record;
  }

  function getSession(req) {
    const cookies = parseCookies(req.headers && req.headers.cookie);
    const sid = cookies[SESSION_COOKIE_NAME];
    if (!sid) return null;
    const entry = sessions.get(sid);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      sessions.delete(sid);
      return null;
    }
    entry.expiresAt = Date.now() + SESSION_TTL_MS;
    return { sid: sid, username: entry.username };
  }

  function createSession(username) {
    const sid = crypto.randomBytes(32).toString("hex");
    sessions.set(sid, {
      username: username,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
    return sid;
  }

  function revokeSession(sid) {
    if (sid) sessions.delete(sid);
  }

  function revokeAllSessions() {
    sessions.clear();
  }

  function checkRateLimit(clientKey) {
    const now = Date.now();
    const history = (loginAttempts.get(clientKey) || []).filter(function (ts) {
      return now - ts < LOGIN_WINDOW_MS;
    });
    loginAttempts.set(clientKey, history);
    return history.length < LOGIN_MAX_ATTEMPTS;
  }

  function recordFailedAttempt(clientKey) {
    const now = Date.now();
    const history = (loginAttempts.get(clientKey) || []).filter(function (ts) {
      return now - ts < LOGIN_WINDOW_MS;
    });
    history.push(now);
    loginAttempts.set(clientKey, history);
  }

  function clearAttempts(clientKey) {
    loginAttempts.delete(clientKey);
  }

  return {
    readAuthRecord: readAuthRecord,
    writeAuthRecord: writeAuthRecord,
    getSession: getSession,
    createSession: createSession,
    revokeSession: revokeSession,
    revokeAllSessions: revokeAllSessions,
    checkRateLimit: checkRateLimit,
    recordFailedAttempt: recordFailedAttempt,
    clearAttempts: clearAttempts,
  };
}

function readArticles(articlesFilePath) {
  try {
    const raw = fs.readFileSync(articlesFilePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

const DEFAULT_SOUND_SETTINGS = {
  mode: "classic",
  customAudioUrl: "",
  customAudioTitle: "",
  volume: 0.45,
  sfxEnabled: true,
};

function readSoundSettings(soundFilePath) {
  try {
    const raw = fs.readFileSync(soundFilePath, "utf8");
    const parsed = JSON.parse(raw);
    return Object.assign({}, DEFAULT_SOUND_SETTINGS, parsed || {});
  } catch (err) {
    if (err.code === "ENOENT") return Object.assign({}, DEFAULT_SOUND_SETTINGS);
    throw err;
  }
}

function writeSoundSettings(soundFilePath, input) {
  const allowedModes = ["classic", "jawa", "calm", "custom"];
  const mode = allowedModes.indexOf(input.mode) !== -1 ? input.mode : "classic";
  const volumeNum = Number(input.volume);
  const volume = Number.isFinite(volumeNum) ? Math.min(1, Math.max(0.05, volumeNum)) : 0.45;
  const settings = {
    mode: mode,
    customAudioUrl: String(input.customAudioUrl || "").trim(),
    customAudioTitle: String(input.customAudioTitle || "").trim(),
    volume: volume,
    sfxEnabled: input.sfxEnabled !== false,
    updatedAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(soundFilePath), { recursive: true });
  fs.writeFileSync(soundFilePath, JSON.stringify(settings, null, 2) + "\n", "utf8");
  return settings;
}

function writeArticles(articlesFilePath, articles) {
  fs.mkdirSync(path.dirname(articlesFilePath), { recursive: true });
  fs.writeFileSync(articlesFilePath, JSON.stringify(articles, null, 2) + "\n", "utf8");
}

function readBody(req, maxBytes) {
  return new Promise(function (resolve, reject) {
    if (typeof req._mockBody === "string") {
      if (Buffer.byteLength(req._mockBody, "utf8") > maxBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        return;
      }
      resolve(req._mockBody);
      return;
    }

    const chunks = [];
    let size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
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

function sanitizeSlug(input, fallback) {
  const base = String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return base || fallback;
}

function normalizeArticle(input, existingId) {
  const title = String(input.title || "").trim();
  const category = String(input.category || "Dokumentasi Produksi").trim();
  const desc = String(input.desc || "").trim();
  if (!title || !desc) {
    throw Object.assign(new Error("Judul dan ringkasan wajib diisi."), { statusCode: 400 });
  }

  const rawParagraphs = Array.isArray(input.article)
    ? input.article
    : String(input.article || "").split(/\n\s*\n/);
  const article = rawParagraphs
    .map(function (p) {
      return String(p || "").trim();
    })
    .filter(Boolean);

  if (article.length === 0) {
    article.push(desc);
  }

  const rawSpecs = Array.isArray(input.specs)
    ? input.specs
    : String(input.specs || "").split(",");
  const specs = rawSpecs
    .map(function (s) {
      return String(s || "").trim();
    })
    .filter(Boolean);

  const id = existingId || sanitizeSlug(input.id || title, "artikel-" + Date.now());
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

function createServer(options) {
  const opts = options || {};
  const articlesFilePath = opts.articlesFile || ARTICLES_FILE;
  const soundFilePath = opts.soundFile || SOUND_FILE;
  const authFilePath = opts.authFile || AUTH_FILE;
  const uploadsDirPath = opts.uploadsDir || UPLOADS_DIR;
  const audioDirPath = opts.audioDir || AUDIO_DIR;
  const authStore = createAuthStore(authFilePath);

  async function handleApiRequest(req, res, pathname) {
    const method = String(req.method || "GET").toUpperCase();
    const session = authStore.getSession(req);
    const clientKey =
      (req.socket && req.socket.remoteAddress) || "127.0.0.1";

    try {
      // Auth status & session management
      if (pathname === "/api/auth/status" && method === "GET") {
        const record = authStore.readAuthRecord();
        return sendJson(res, 200, {
          initialized: Boolean(record),
          authenticated: Boolean(session),
          username: session ? session.username : null,
        });
      }

      if (pathname === "/api/auth/setup" && method === "POST") {
        if (authStore.readAuthRecord()) {
          return sendJson(res, 403, {
            error: "Akun admin sudah dibuat. Silakan login.",
          });
        }
        const bodyStr = await readBody(req, MAX_JSON_BYTES);
        const payload = JSON.parse(bodyStr || "{}");
        const record = authStore.writeAuthRecord(
          payload.username,
          payload.password
        );
        const sid = authStore.createSession(record.username);
        return sendJson(
          res,
          201,
          {
            authenticated: true,
            username: record.username,
          },
          { "Set-Cookie": buildSessionCookie(sid, Math.floor(SESSION_TTL_MS / 1000)) }
        );
      }

      if (pathname === "/api/auth/login" && method === "POST") {
        const record = authStore.readAuthRecord();
        if (!record) {
          return sendJson(res, 409, {
            error: "Belum ada akun admin. Buat akun terlebih dahulu.",
          });
        }
        if (!authStore.checkRateLimit(clientKey)) {
          return sendJson(res, 429, {
            error: "Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.",
          });
        }
        const bodyStr = await readBody(req, MAX_JSON_BYTES);
        const payload = JSON.parse(bodyStr || "{}");
        const username = String(payload.username || "").trim();
        const password = String(payload.password || "");

        if (username !== record.username || !verifyPassword(password, record)) {
          authStore.recordFailedAttempt(clientKey);
          return sendJson(res, 401, {
            error: "Username atau password tidak sesuai.",
          });
        }

        authStore.clearAttempts(clientKey);
        const sid = authStore.createSession(record.username);
        return sendJson(
          res,
          200,
          {
            authenticated: true,
            username: record.username,
          },
          { "Set-Cookie": buildSessionCookie(sid, Math.floor(SESSION_TTL_MS / 1000)) }
        );
      }

      if (pathname === "/api/auth/logout" && method === "POST") {
        if (session) authStore.revokeSession(session.sid);
        return sendJson(
          res,
          200,
          { authenticated: false },
          { "Set-Cookie": buildSessionCookie("", 0) }
        );
      }

      if (pathname === "/api/auth/password" && method === "POST") {
        if (!session) {
          return sendJson(res, 401, { error: "Harus login terlebih dahulu." });
        }
        const record = authStore.readAuthRecord();
        if (!record) {
          return sendJson(res, 404, { error: "Akun admin tidak ditemukan." });
        }
        const bodyStr = await readBody(req, MAX_JSON_BYTES);
        const payload = JSON.parse(bodyStr || "{}");
        if (!verifyPassword(payload.currentPassword, record)) {
          return sendJson(res, 401, { error: "Password saat ini salah." });
        }
        const nextUser = String(payload.newUsername || record.username).trim();
        const updated = authStore.writeAuthRecord(nextUser, payload.newPassword);
        authStore.revokeAllSessions();
        const newSid = authStore.createSession(updated.username);
        return sendJson(
          res,
          200,
          {
            authenticated: true,
            username: updated.username,
          },
          { "Set-Cookie": buildSessionCookie(newSid, Math.floor(SESSION_TTL_MS / 1000)) }
        );
      }

      // Articles API
      if (pathname === "/api/articles" && method === "GET") {
        const all = readArticles(articlesFilePath);
        const visible = session
          ? all
          : all.filter(function (item) {
              return item && item.status !== "draft";
            });
        return sendJson(res, 200, { articles: visible });
      }

      if (pathname === "/api/sound-settings" && method === "GET") {
        return sendJson(res, 200, { settings: readSoundSettings(soundFilePath) });
      }

      // Protected mutations below require valid admin session
      if (!session) {
        return sendJson(res, 401, {
          error: "Sesi admin diperlukan. Silakan login terlebih dahulu.",
        });
      }

      if (pathname === "/api/sound-settings" && method === "PUT") {
        const bodyStr = await readBody(req, MAX_JSON_BYTES);
        const payload = JSON.parse(bodyStr || "{}");
        const saved = writeSoundSettings(soundFilePath, payload);
        return sendJson(res, 200, { settings: saved });
      }

      if (pathname === "/api/upload-audio" && method === "POST") {
        const bodyStr = await readBody(req, MAX_AUDIO_BYTES + 262144);
        const payload = JSON.parse(bodyStr || "{}");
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
        const ext = EXT_BY_AUDIO_MIME[mime] || ".mp3";
        const buffer = Buffer.from(match[2], "base64");
        if (buffer.length === 0 || buffer.length > MAX_AUDIO_BYTES) {
          return sendJson(res, 413, { error: "Ukuran file audio maksimal 12 MB." });
        }

        fs.mkdirSync(audioDirPath, { recursive: true });
        const baseName = sanitizeSlug(path.parse(String(payload.filename || "musik")).name, "musik");
        const fileName = Date.now() + "-" + baseName + ext;
        fs.writeFileSync(path.join(audioDirPath, fileName), buffer);

        return sendJson(res, 201, {
          audioUrl: "assets/audio/" + fileName,
          title: path.parse(String(payload.filename || "Musik Latar")).name,
        });
      }

      if (pathname === "/api/articles" && method === "POST") {
        const bodyStr = await readBody(req, MAX_JSON_BYTES);
        const payload = JSON.parse(bodyStr || "{}");
        const articles = readArticles(articlesFilePath);

        let candidateId = sanitizeSlug(payload.id || payload.title, "artikel-" + Date.now());
        if (articles.some((a) => a.id === candidateId)) {
          candidateId = candidateId + "-" + String(Date.now()).slice(-4);
        }
        const created = normalizeArticle(payload, candidateId);

        if (payload.position === "bottom") {
          articles.push(created);
        } else {
          articles.unshift(created);
        }
        writeArticles(articlesFilePath, articles);
        return sendJson(res, 201, { article: created, articles: articles });
      }

      if (pathname === "/api/articles" && method === "PUT") {
        const bodyStr = await readBody(req, MAX_JSON_BYTES);
        const payload = JSON.parse(bodyStr || "{}");
        if (!Array.isArray(payload.articles)) {
          return sendJson(res, 400, { error: "Field articles harus berupa array." });
        }
        const normalized = payload.articles.map((item) => normalizeArticle(item, item.id));
        writeArticles(articlesFilePath, normalized);
        return sendJson(res, 200, { articles: normalized });
      }

      if (pathname.startsWith("/api/articles/")) {
        const id = decodeURIComponent(pathname.slice("/api/articles/".length));
        const articles = readArticles(articlesFilePath);
        const idx = articles.findIndex((a) => a.id === id);
        if (idx === -1) {
          return sendJson(res, 404, { error: "Artikel tidak ditemukan." });
        }

        if (method === "PUT") {
          const bodyStr = await readBody(req, MAX_JSON_BYTES);
          const payload = JSON.parse(bodyStr || "{}");
          const updated = normalizeArticle(payload, id);
          articles[idx] = updated;
          writeArticles(articlesFilePath, articles);
          return sendJson(res, 200, { article: updated, articles: articles });
        }

        if (method === "DELETE") {
          const removed = articles.splice(idx, 1)[0];
          writeArticles(articlesFilePath, articles);
          return sendJson(res, 200, { removed: removed, articles: articles });
        }
      }

      if (pathname === "/api/uploads" && method === "GET") {
        const listDir = function (dirPath, urlPrefix) {
          try {
            return fs
              .readdirSync(dirPath)
              .filter(function (name) {
                return /\.(jpg|jpeg|png|webp)$/i.test(name);
              })
              .map(function (name) {
                const stat = fs.statSync(path.join(dirPath, name));
                return {
                  name: name,
                  url: urlPrefix + name,
                  mtimeMs: stat.mtimeMs,
                };
              });
          } catch (_err) {
            return [];
          }
        };

        const uploads = listDir(uploadsDirPath, "assets/uploads/").sort(function (a, b) {
          return b.mtimeMs - a.mtimeMs;
        });
        const docs = listDir(path.join(ROOT_DIR, "assets", "docs"), "assets/docs/");
        return sendJson(res, 200, {
          uploads: uploads.map((f) => f.url),
          docs: docs.map((f) => f.url),
        });
      }

      if (pathname === "/api/upload" && method === "POST") {
        const bodyStr = await readBody(req, MAX_UPLOAD_BYTES + 262144);
        const payload = JSON.parse(bodyStr || "{}");
        const dataUrl = String(payload.dataUrl || "");
        const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
        if (!match) {
          return sendJson(res, 400, {
            error: "Format gambar harus JPG, PNG, atau WebP valid.",
          });
        }

        const mime = match[1].toLowerCase();
        const ext = EXT_BY_IMAGE_MIME[mime];
        const buffer = Buffer.from(match[2], "base64");
        if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
          return sendJson(res, 413, { error: "Ukuran gambar maksimal 8 MB." });
        }

        fs.mkdirSync(uploadsDirPath, { recursive: true });
        const baseName = sanitizeSlug(path.parse(String(payload.filename || "foto")).name, "foto");
        const fileName = Date.now() + "-" + baseName + ext;
        fs.writeFileSync(path.join(uploadsDirPath, fileName), buffer);

        return sendJson(res, 201, { imageUrl: "assets/uploads/" + fileName });
      }

      return sendJson(res, 404, { error: "API endpoint tidak ditemukan." });
    } catch (err) {
      const code = err.statusCode || (err instanceof SyntaxError ? 400 : 500);
      return sendJson(res, code, { error: err.message || "Terjadi kesalahan server." });
    }
  }

  return http.createServer(function (req, res) {
    const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);

    if (reqPath.startsWith("/api/")) {
      handleApiRequest(req, res, reqPath);
      return;
    }

    const safeRel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    const targetPath = path.resolve(ROOT_DIR, safeRel);

    // Block direct HTTP access to auth credentials file
    if (
      targetPath === path.resolve(authFilePath) ||
      (!targetPath.startsWith(ROOT_DIR + path.sep) &&
        targetPath !== path.join(ROOT_DIR, "index.html"))
    ) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    fs.readFile(targetPath, function (err, content) {
      if (err) {
        res.writeHead(err.code === "ENOENT" ? 404 : 500, {
          "Content-Type": "text/plain; charset=utf-8",
        });
        res.end(err.code === "ENOENT" ? "Not Found" : "Internal Server Error");
        return;
      }

      const ext = path.extname(targetPath).toLowerCase();
      const respHeaders = {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      };
      if (safeRel === "admin.html" || safeRel === "admin.js") {
        respHeaders["Cache-Control"] = "no-store";
      }
      res.writeHead(200, respHeaders);
      res.end(content);
    });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, "127.0.0.1", function () {
    console.log("PHONO PRINT TEGAL Katalog Redesign running at http://127.0.0.1:" + PORT);
  });
}

module.exports = { createServer };
