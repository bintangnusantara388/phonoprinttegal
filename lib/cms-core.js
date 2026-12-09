const crypto = require("crypto");

const SESSION_COOKIE_NAME = "phono_admin_sid";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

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

const DEFAULT_SOUND_SETTINGS = {
  mode: "classic",
  customAudioUrl: "",
  customAudioTitle: "",
  volume: 0.45,
  sfxEnabled: true,
};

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

function buildSessionCookie(token, maxAgeSeconds, options) {
  const opts = options || {};
  const parts = [
    SESSION_COOKIE_NAME + "=" + encodeURIComponent(token || ""),
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=" + String(maxAgeSeconds),
  ];
  if (opts.secure) {
    parts.push("Secure");
  }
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

function verifySecretPassword(candidatePassword, configuredSecret) {
  const expectedRaw = String(configuredSecret || "");
  if (!expectedRaw) return false;
  if (expectedRaw.startsWith("scrypt:")) {
    const parts = expectedRaw.split(":");
    if (parts.length !== 3) return false;
    return verifyPassword(candidatePassword, { salt: parts[1], hash: parts[2] });
  }
  const candDigest = crypto
    .createHash("sha256")
    .update(String(candidatePassword || ""), "utf8")
    .digest();
  const expDigest = crypto
    .createHash("sha256")
    .update(expectedRaw, "utf8")
    .digest();
  return crypto.timingSafeEqual(candDigest, expDigest);
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64url");
}

function signStatelessToken(payloadObj, secret) {
  const cleanSecret = String(secret || "");
  if (!cleanSecret) {
    throw new Error("SESSION_SECRET is required to sign stateless tokens.");
  }
  const encodedPayload = base64UrlEncode(JSON.stringify(payloadObj));
  const sig = crypto
    .createHmac("sha256", cleanSecret)
    .update(encodedPayload)
    .digest("base64url");
  return encodedPayload + "." + sig;
}

function verifyStatelessToken(token, secret) {
  const cleanSecret = String(secret || "");
  if (!cleanSecret || typeof token !== "string") return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encodedPayload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", cleanSecret)
    .update(encodedPayload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!payload || !payload.username || !payload.exp || Date.now() > Number(payload.exp)) {
      return null;
    }
    return payload;
  } catch (_err) {
    return null;
  }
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

function normalizeSoundSettings(input) {
  const allowedModes = ["classic", "jawa", "calm", "custom"];
  const mode = allowedModes.indexOf(input.mode) !== -1 ? input.mode : "classic";
  const volumeNum = Number(input.volume);
  const volume = Number.isFinite(volumeNum) ? Math.min(1, Math.max(0.05, volumeNum)) : 0.45;
  return {
    mode: mode,
    customAudioUrl: String(input.customAudioUrl || "").trim(),
    customAudioTitle: String(input.customAudioTitle || "").trim(),
    volume: volume,
    sfxEnabled: input.sfxEnabled !== false,
    updatedAt: new Date().toISOString(),
  };
}

function filterPublishedArticles(articles) {
  return (Array.isArray(articles) ? articles : []).filter(function (item) {
    return item && item.status !== "draft";
  });
}

module.exports = {
  SESSION_COOKIE_NAME: SESSION_COOKIE_NAME,
  SESSION_TTL_MS: SESSION_TTL_MS,
  EXT_BY_IMAGE_MIME: EXT_BY_IMAGE_MIME,
  EXT_BY_AUDIO_MIME: EXT_BY_AUDIO_MIME,
  DEFAULT_SOUND_SETTINGS: DEFAULT_SOUND_SETTINGS,
  parseCookies: parseCookies,
  buildSessionCookie: buildSessionCookie,
  hashPassword: hashPassword,
  verifyPassword: verifyPassword,
  verifySecretPassword: verifySecretPassword,
  signStatelessToken: signStatelessToken,
  verifyStatelessToken: verifyStatelessToken,
  sanitizeSlug: sanitizeSlug,
  normalizeArticle: normalizeArticle,
  normalizeSoundSettings: normalizeSoundSettings,
  filterPublishedArticles: filterPublishedArticles,
};
