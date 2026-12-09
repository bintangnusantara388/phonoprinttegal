const DEFAULT_REPO = "bintangnusantara388/phonoprinttegal";
const DEFAULT_BRANCH = "main";

function validateRepoSlug(repo) {
  const clean = String(repo || DEFAULT_REPO).trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(clean)) {
    throw Object.assign(new Error("Format repo harus owner/nama-repo."), { statusCode: 400 });
  }
  return clean;
}

function validateBranch(branch) {
  const clean = String(branch || DEFAULT_BRANCH).trim();
  if (!/^[A-Za-z0-9_.-]{1,64}$/.test(clean)) {
    throw Object.assign(new Error("Nama branch GitHub tidak valid."), { statusCode: 400 });
  }
  return clean;
}

function validateRepoPath(filePath) {
  const clean = String(filePath || "").replace(/\\/g, "/").replace(/^\/+/, "");
  const allowedPrefix =
    clean.startsWith("data/") ||
    clean.startsWith("assets/uploads/") ||
    clean.startsWith("assets/audio/") ||
    clean === "assets/docs" ||
    clean.startsWith("assets/docs/");
  if (!clean || clean.includes("..") || !allowedPrefix) {
    throw Object.assign(new Error("Path file repositori tidak diizinkan."), { statusCode: 400 });
  }
  return clean;
}

function createGitHubStore(options) {
  const opts = options || {};
  const token = String(opts.token || "").trim();
  const repo = validateRepoSlug(opts.repo);
  const branch = validateBranch(opts.branch);
  const fetchFn = opts.fetchFn || globalThis.fetch;

  if (!token) {
    throw Object.assign(new Error("Token GitHub belum dikonfigurasi."), { statusCode: 400 });
  }
  if (typeof fetchFn !== "function") {
    throw new Error("Fetch API is unavailable in this Node runtime.");
  }

  function buildHeaders(hasBody) {
    const h = {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "phono-print-tegal-cms",
    };
    if (hasBody) h["Content-Type"] = "application/json";
    return h;
  }

  async function ghRequest(apiPath, init) {
    const url = "https://api.github.com/repos/" + repo + apiPath;
    const res = await fetchFn(
      url,
      Object.assign({}, init || {}, {
        headers: Object.assign(buildHeaders(Boolean(init && init.body)), (init && init.headers) || {}),
      })
    );
    const data = await res.json().catch(function () {
      return {};
    });
    return { res: res, data: data };
  }

  async function verifyWriteAccess() {
    const { res, data } = await ghRequest("", { method: "GET", cache: "no-store" });
    if (!res.ok) {
      const msg =
        res.status === 401
          ? "Token GitHub tidak valid atau kedaluwarsa."
          : res.status === 404
          ? "Repositori tidak ditemukan atau token tidak memiliki izin."
          : (data && data.message) || "Gagal verifikasi repositori GitHub.";
      throw Object.assign(new Error(msg), { statusCode: res.status });
    }
    const perms = data && data.permissions;
    if (perms && perms.push === false && !perms.admin && !perms.maintain) {
      throw Object.assign(
        new Error("Token hanya memiliki akses baca. Aktifkan izin Contents: Read & write."),
        { statusCode: 403 }
      );
    }
    return {
      repo: repo,
      branch: branch,
      owner: (data && data.owner && data.owner.login) || repo.split("/")[0],
    };
  }

  async function getFile(filePath) {
    const cleanPath = validateRepoPath(filePath);
    const encodedPath = cleanPath.split("/").map(encodeURIComponent).join("/");
    const { res, data } = await ghRequest(
      "/contents/" + encodedPath + "?ref=" + encodeURIComponent(branch),
      { method: "GET", cache: "no-store" }
    );
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      throw Object.assign(
        new Error((data && data.message) || "Gagal membaca file dari GitHub."),
        { statusCode: res.status }
      );
    }
    const rawB64 = String(data.content || "").replace(/\s+/g, "");
    const buffer = Buffer.from(rawB64, "base64");
    return {
      sha: data.sha,
      buffer: buffer,
      text: buffer.toString("utf8"),
      downloadUrl: data.download_url || "",
    };
  }

  async function putFile(filePath, contentBufferOrString, message, sha) {
    const cleanPath = validateRepoPath(filePath);
    const encodedPath = cleanPath.split("/").map(encodeURIComponent).join("/");
    const buf = Buffer.isBuffer(contentBufferOrString)
      ? contentBufferOrString
      : Buffer.from(String(contentBufferOrString), "utf8");
    const body = {
      message: String(message || "Update " + cleanPath),
      content: buf.toString("base64"),
      branch: branch,
    };
    if (sha) body.sha = sha;

    const { res, data } = await ghRequest("/contents/" + encodedPath, {
      method: "PUT",
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw Object.assign(
        new Error((data && data.message) || "Gagal menyimpan file ke GitHub."),
        { statusCode: res.status }
      );
    }
    return {
      sha: data && data.content && data.content.sha,
      commitUrl: data && data.commit && data.commit.html_url,
    };
  }

  async function mutateJsonFile(filePath, defaultValue, mutatorFn, commitMessage) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const existing = await getFile(filePath);
      let current = defaultValue;
      if (existing && existing.text) {
        try {
          current = JSON.parse(existing.text);
        } catch (_err) {
          current = defaultValue;
        }
      }
      const nextValue = await mutatorFn(current);
      try {
        const result = await putFile(
          filePath,
          JSON.stringify(nextValue, null, 2) + "\n",
          commitMessage,
          existing ? existing.sha : undefined
        );
        return { value: nextValue, commitUrl: result.commitUrl };
      } catch (err) {
        if (err && err.statusCode === 409 && attempt === 0) {
          continue;
        }
        throw err;
      }
    }
    throw new Error("Gagal sinkronisasi data karena konflik versi di GitHub.");
  }

  async function listImageDir(dirPath) {
    const cleanDir = validateRepoPath(dirPath);
    const encodedPath = cleanDir.split("/").map(encodeURIComponent).join("/");
    const { res, data } = await ghRequest(
      "/contents/" + encodedPath + "?ref=" + encodeURIComponent(branch),
      { method: "GET", cache: "no-store" }
    );
    if (res.status === 404 || !Array.isArray(data)) return [];
    if (!res.ok) return [];
    return data
      .filter(function (item) {
        return item && item.type === "file" && /\.(jpg|jpeg|png|webp)$/i.test(item.name);
      })
      .map(function (item) {
        return {
          name: item.name,
          url: cleanDir + "/" + item.name,
          downloadUrl: item.download_url || "",
        };
      });
  }

  return {
    repo: repo,
    branch: branch,
    verifyWriteAccess: verifyWriteAccess,
    getFile: getFile,
    putFile: putFile,
    mutateJsonFile: mutateJsonFile,
    listImageDir: listImageDir,
  };
}

module.exports = {
  DEFAULT_REPO: DEFAULT_REPO,
  DEFAULT_BRANCH: DEFAULT_BRANCH,
  validateRepoSlug: validateRepoSlug,
  validateBranch: validateBranch,
  validateRepoPath: validateRepoPath,
  createGitHubStore: createGitHubStore,
};
