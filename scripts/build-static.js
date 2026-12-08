const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");
const DEFAULT_OUT_DIR = path.join(ROOT_DIR, "_site");

const STATIC_FILES = [
  "index.html",
  "styles.css",
  "app.js",
  "sound.js",
  "admin.html",
  "admin.css",
  "admin.js",
  ".nojekyll",
];

const DATA_FILES = [
  "themes.js",
  "articles.json",
  "sound-settings.json",
];

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach(function (entry) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    });
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function buildStaticSite(outDir) {
  const targetDir = path.resolve(outDir || DEFAULT_OUT_DIR);
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  STATIC_FILES.forEach(function (file) {
    const src = path.join(ROOT_DIR, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(targetDir, file));
    }
  });

  copyRecursive(path.join(ROOT_DIR, "assets"), path.join(targetDir, "assets"));

  const outDataDir = path.join(targetDir, "data");
  fs.mkdirSync(outDataDir, { recursive: true });
  DATA_FILES.forEach(function (file) {
    const src = path.join(ROOT_DIR, "data", file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(outDataDir, file));
    }
  });

  return targetDir;
}

if (require.main === module) {
  const out = buildStaticSite(DEFAULT_OUT_DIR);
  console.log("Static site bundle built at " + out);
}

module.exports = { buildStaticSite };
