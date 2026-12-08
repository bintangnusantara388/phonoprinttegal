/**
 * Complete catalog data for PHONO PRINT TEGAL (smstory.id reseller: phono-print-tegal).
 * Preserves all 120 live themes, 19 categories, demo links, thumbnail URLs, and WhatsApp order actions.
 */
window.PHONO_CATALOG = (function () {
  const RESELLER_SLUG = "phono-print-tegal";
  const BRAND_NAME = "PHONO PRINT TEGAL";
  const WHATSAPP_NUMBER = "6285117010026";
  const CATALOG_URL = "https://smstory.id/katalog-tema?sr=phono-print-tegal";
  const VIDEO_CATALOG_URL = "https://smstory.id/katalog-tema-video?sr=phono-print-tegal";

  const BRAND = {
    name: BRAND_NAME,
    resellerSlug: RESELLER_SLUG,
    location: "Wangandawa, Kec. Talang, Kab. Tegal, Jawa Tengah 52193",
    address:
      "Gg. Kenanga No.20, RT.004/RW.001, Wangandawa, Kec. Talang, Kabupaten Tegal, Jawa Tengah 52193",
    tagline: "Percetakan Fisik & Undangan Digital",
    description:
      "Solusi lengkap undangan website (mulai Rp80.000), undangan video adat (mulai Rp70.000), serta percetakan offset & digital printing untuk promosi, kemasan UMKM, undangan cetak Art Paper/Art Carton, banner, lanyard, dan souvenir.",
    logoUrl:
      "https://app.smstory.id/assets/uploads/sub_reseller/logo/2c17e5bcc4650ebccbeeedfe283ff2e4.png",
    floralDividerUrl:
      "https://smstory.id/assets/upload/8abe403aa2c97f656f89f8270f1fad46.png",
    catalogUrl: CATALOG_URL,
    videoCatalogUrl: VIDEO_CATALOG_URL,
    whatsappNumber: WHATSAPP_NUMBER,
    instagramUrl: "https://www.instagram.com/phono.print_tegal/",
    instagramHandle: "@phono.print_tegal",
    shopeeUrl: "https://s.shopee.co.id/1gFXZucM40",
    googleDocsUrl: "https://share.google/8VSQJAwGPCfPnIi1X",
    pricingSummary: {
      webMin: "Rp80.000",
      webMax: "Rp150.000",
      videoMin: "Rp70.000",
      videoMax: "Rp90.000",
      turnaround: "1–2 Hari",
    },
  };

  /**
   * High-level aesthetic collections so visitors don't have to decode internal category codes.
   */
  const COLLECTIONS = [
    { id: "all", label: "Semua Tema", icon: "grid" },
    { id: "tradisional", label: "Adat Nusantara", icon: "crown" },
    { id: "floral", label: "Floral & Romantis", icon: "flower" },
    { id: "modern", label: "Modern & Minimalis", icon: "sparkles" },
    { id: "elegan", label: "Elegan & Bingkai", icon: "frame" },
    { id: "tematik", label: "Etnik & Salju", icon: "snowflake" },
    { id: "aqiqah", label: "Aqiqah & Bayi", icon: "baby" },
  ];

  /**
   * Exact 19 original categories from #filterKategori mapped to user-friendly hints & collections.
   */
  const CATEGORY_META = {
    adat: {
      label: "Adat",
      friendlyName: "Adat Nusantara",
      collection: "tradisional",
      subtitle: "Motif budaya klasik & ornamentik tradisional",
    },
    psh: {
      label: "PSH",
      friendlyName: "PSH Modern Photo",
      collection: "modern",
      subtitle: "Foto sampul berpadu aksen floral lembut",
    },
    mss: {
      label: "MSS",
      friendlyName: "MSS Clean Editorial",
      collection: "modern",
      subtitle: "Tata letak modern bersih & mudah dibaca",
    },
    nursa: {
      label: "NURSA",
      friendlyName: "NURSA Soft Aesthetic",
      collection: "modern",
      subtitle: "Nuansa lembut dengan komposisi kontemporer",
    },
    "love-cartoon": {
      label: "LOVE-CARTOON",
      friendlyName: "Love Cartoon",
      collection: "floral",
      subtitle: "Ilustrasi karakter pasangan romantis",
    },
    "butterfly-fx": {
      label: "Butterfly-FX",
      friendlyName: "Butterfly FX",
      collection: "floral",
      subtitle: "Animasi kupu-kupu interaktif yang manis",
    },
    swn: {
      label: "SWN",
      friendlyName: "SWN Timeless",
      collection: "modern",
      subtitle: "Tipografi anggun & navigasi serbaguna",
    },
    wavy: {
      label: "Wavy",
      friendlyName: "Wavy Botanical",
      collection: "floral",
      subtitle: "Aksen gelombang dinamis & bunga pastel",
    },
    aqiqah: {
      label: "Aqiqah",
      friendlyName: "Aqiqah & Syukuran",
      collection: "aqiqah",
      subtitle: "Khusus tasyakuran aqiqah & kelahiran buah hati",
    },
    ethnic: {
      label: "Ethnic",
      friendlyName: "Ethnic Heritage",
      collection: "tematik",
      subtitle: "Sentuhan etnik hangat & berkarakter",
    },
    "autoplay-floral-dance": {
      label: "Autoplay-Floral-Dance",
      friendlyName: "Floral Dance",
      collection: "floral",
      subtitle: "Gerak kelopak bunga otomatis & romantis",
    },
    "full-pattern": {
      label: "Full-Pattern",
      friendlyName: "Full Pattern",
      collection: "floral",
      subtitle: "Latar motif penuh yang mewah & artistik",
    },
    "snowflakes-effect": {
      label: "Snowflakes-Effect",
      friendlyName: "Snowflakes Effect",
      collection: "tematik",
      subtitle: "Efek partikel salju berkilau nan dreamy",
    },
    wide: {
      label: "Wide",
      friendlyName: "Wide Canvas",
      collection: "modern",
      subtitle: "Tampilan lebar lega ala majalah digital",
    },
    sm: {
      label: "SM",
      friendlyName: "SM Signature",
      collection: "modern",
      subtitle: "Desain signature serasi untuk berbagai konsep",
    },
    card: {
      label: "Card",
      friendlyName: "Card Layout",
      collection: "elegan",
      subtitle: "Konsep kartu undangan eksklusif & gelap",
    },
    boxed: {
      label: "Boxed",
      friendlyName: "Boxed Frame",
      collection: "elegan",
      subtitle: "Konten terbingkai rapi dengan fokus visual kuat",
    },
    frame: {
      label: "Frame",
      friendlyName: "Classic Frame",
      collection: "elegan",
      subtitle: "Bingkai artistik yang menonjolkan foto & nama",
    },
    "simple-corner": {
      label: "Simple-Corner",
      friendlyName: "Simple Corner",
      collection: "elegan",
      subtitle: "Ornamen sudut minimalis yang bersih & tenang",
    },
  };

  /**
   * Raw tuple list: [name, slug, categorySlug, imageFilename, customHint?]
   */
  const RAW_THEMES = [
    ["Sunda-01", "sunda-01", "adat", "38aa7129f852a91bcdc8559625d28141.png", "Adat Sunda • Krem & Emas Klasik"],
    ["Jawa-01", "jawa-01", "adat", "bcc99f040cb9135a34574fa46ff3f359.png", "Adat Jawa • Cokelat Wayang Emas"],
    ["Minang-01", "minang-01", "adat", "2677ffb8d2e4a3c2d92063f0dd7a1eb1.png", "Adat Minang • Merah Marun & Emas"],
    ["PSH-01", "psh-01", "psh", "5077e38bb7c76d3c5f6d7a186213f825.png", "Foto Cover • Warm Taupe & Floral"],
    ["PSH-02", "psh-02", "psh", "714d36b6cec97f74abcfbfe7d060f903.png", "Foto Cover • Dusty Rose Romantis"],
    ["PSH-03", "psh-03", "psh", "92e6ea934e3262b0037f02e4063ac567.png", "Foto Cover • Sage Green Alami"],
    ["PSH-04", "psh-04", "psh", "73cadf4cd32922d6cf1ac450693b49b0.png"],
    ["PSH-05", "psh-05", "psh", "bee76f1c2f45b168396843f5d691f63b.png"],
    ["PSH-06", "psh-06", "psh", "601f3fa94996af59011b6150a9a15415.png"],
    ["MSS-01", "mss-01", "mss", "9f641fe88413cd26611bab0ffa759d8f.png"],
    ["MSS-02", "mss-02", "mss", "ad183fd0c5f30505cc37fcc8842c398a.png"],
    ["MSS-03", "mss-03", "mss", "7cee82566495093c8599e4eb1b8f367d.png"],
    ["MSS-04", "mss-04", "mss", "0af0641a572f4705dc242e1210d6ed60.png"],
    ["MSS-05", "mss-05", "mss", "fec178e3568d530216f6f2af17cd8133.png"],
    ["MSS-06", "mss-06", "mss", "b66425307ee108edacce8fdabc504239.png"],
    ["NURSA-01", "nursa-01", "nursa", "eae4bfb1b70d1490a154435b12b8834c.png"],
    ["NURSA-02", "nursa-02", "nursa", "c64481f8dc2a89f10e20b00b534b1560.png"],
    ["NURSA-03", "nursa-03", "nursa", "cbb06127f8b64cc68364194f8ebd6b52.png"],
    ["NURSA-04", "nursa-04", "nursa", "485a4d1c42fedb42698b57436f6c4bf7.png"],
    ["NURSA-05", "nursa-05", "nursa", "c3863224942cf0b5f732e779eca08dd9.png"],
    ["NURSA-06", "nursa-06", "nursa", "4594929ecc9c564a2d0cdd7409fdf31d.png"],
    ["LOVE-CARTOON-01", "love-cartoon-01", "love-cartoon", "89b8c6cf5f8514bbffa379837ef0033c.png"],
    ["LOVE-CARTOON-02", "love-cartoon-02", "love-cartoon", "79277395b177227927e9d9c096af4d36.png"],
    ["LOVE-CARTOON-03", "love-cartoon-03", "love-cartoon", "64d44994b0b4fb31c1e56663c79461b7.png"],
    ["Butterfly-FX-01", "butterfly-fx-01", "butterfly-fx", "b780c1f51c7a01a4994c5b2b96cfd719.png"],
    ["Butterfly-FX-02", "butterfly-fx-02", "butterfly-fx", "f88a037663a248d8f13a646afb4fb859.png"],
    ["Butterfly-FX-03", "butterfly-fx-03", "butterfly-fx", "50c8638954b338d2bfb42037f79923f1.png"],
    ["SWN-01", "swn-01", "swn", "d67292dd9f60f381c3fcd3d5a86b819f.png"],
    ["SWN-02", "swn-02", "swn", "e9891e8b8900915ed97b11ce3c330b9a.png"],
    ["SWN-03", "swn-03", "swn", "797cb79c609699e9cc7743aace90d187.png"],
    ["SWN-04", "swn-04", "swn", "5c69b16c7ea8561bfe0990cd3b8ba8ac.png"],
    ["SWN-05", "swn-05", "swn", "21a997c52dbb044c589a76dc26abe107.png"],
    ["SWN-06", "swn-06", "swn", "34beddf49deea46670dffa374a514ddd.png"],
    ["SWN-07", "swn-07", "swn", "ded28b4bcf8b002a4dfabbf081fe0d8a.png"],
    ["SWN-08", "swn-08", "swn", "c48bb9963d0618c63068ba8012be4b5c.png"],
    ["SWN-09", "swn-09", "swn", "66863cd5677fe650501de6471f879e39.png"],
    ["Wavy-SFE-01", "wavy-sfe-01", "wavy", "5a9bc76041920779a32c72f003eb38eb.jpg"],
    ["Wavy-SFE-02", "wavy-sfe-02", "wavy", "f25fd795a2556f40baab0e72c1ecfb9b.jpg"],
    ["Wavy-SFE-03", "wavy-sfe-03", "wavy", "50bc808bcddfb85ba0abe46a43d37d43.jpg"],
    ["Wavy-SFE-04", "wavy-sfe-04", "wavy", "68bbfbce172c9df9e1dbb9b62805fa10.jpg"],
    ["Wavy-SFE-05", "wavy-sfe-05", "wavy", "10594b38d9f6f927aaeba909965b22bc.jpg"],
    ["Wavy-SFE-06", "wavy-sfe-06", "wavy", "848f3d409286598e67b2ed21150fb111.jpg"],
    ["Wavy-SFE-07", "wavy-sfe-07", "wavy", "1bf7e5fa45469b69f02ecd0f3e70b2b3.jpg", "Floral Biru Muda • Efek Partikel Segar"],
    ["Wavy-SFE-08", "wavy-sfe-08", "wavy", "7c25c66d87f3029c7ca4e29d81087228.jpg", "Floral Kuning Hangat • Cerah & Manis"],
    ["Wavy-SFE-09", "wavy-sfe-09", "wavy", "5607733d31d92f51a370c188079c4a20.jpg"],
    ["Aqiqah-givemeart-mks-01", "aqiqah-givemeart-mks-01", "aqiqah", "3d49af9f1174dfc21ca93b15384f154c.png"],
    ["Aqiqah-givemeart-mks-02", "aqiqah-givemeart-mks-02", "aqiqah", "aa67fff923dfa1d4905e5bb7e0775275.png"],
    ["Aqiqah-givemeart-mks-03", "aqiqah-givemeart-mks-03", "aqiqah", "1183454e0ea79bddd6351739b4594900.png"],
    ["Ethnic-SM-01", "ethnic-sm-01", "ethnic", "e3a1c3e3c27a7c62560b84be9891f31e.jpg"],
    ["Ethnic-SM-02", "ethnic-sm-02", "ethnic", "ff6045dfb6caa86fd90626d3ef6cf67b.jpg"],
    ["Ethnic-SM-03", "ethnic-sm-03", "ethnic", "60661d720caadef2ca614c7f791a8a8c.jpg"],
    ["Autoplay-Floral-Dance-01", "autoplay-floral-dance-01", "autoplay-floral-dance", "7d63827db2e689d874f3a0c0c370fbbc.png"],
    ["Autoplay-Floral-Dance-02", "autoplay-floral-dance-02", "autoplay-floral-dance", "8b921a970720ee6e529efedb6f05bf63.png"],
    ["Autoplay-Floral-Dance-03", "autoplay-floral-dance-03", "autoplay-floral-dance", "982bd32bb51655b63e2b424e3c1e4d21.png"],
    ["Autoplay-Floral-Dance-04", "autoplay-floral-dance-04", "autoplay-floral-dance", "5b5db3daa279c89a375637afbc783602.png"],
    ["Autoplay-Floral-Dance-05", "autoplay-floral-dance-05", "autoplay-floral-dance", "eaaa5dbcffb3460742c14ca662708951.png"],
    ["Autoplay-Floral-Dance-06", "autoplay-floral-dance-06", "autoplay-floral-dance", "adc8551401baffcbb8e51d7e71b38ea6.png"],
    ["Autoplay-Floral-Dance-07", "autoplay-floral-dance-07", "autoplay-floral-dance", "1c2af95deedba4424c3bc86ce75952c3.png"],
    ["Autoplay-Floral-Dance-08", "autoplay-floral-dance-08", "autoplay-floral-dance", "65d03aefd2963040b63169507ec44313.png"],
    ["Autoplay-Floral-Dance-09", "autoplay-floral-dance-09", "autoplay-floral-dance", "b709e7a4d639914efe46ac41d9463f2c.png"],
    ["Full-Pattern-01", "full-pattern-01", "full-pattern", "b0db60020199965ebfc65d6439c63cdc.jpg"],
    ["Full-Pattern-02", "full-pattern-02", "full-pattern", "f9e065f67704559e0be908335e3cbf40.jpg"],
    ["Full-Pattern-03", "full-pattern-03", "full-pattern", "432018e5aeceec40a5334af40b553794.jpg"],
    ["Full-Pattern-SFE-04", "full-pattern-sfe-04", "full-pattern", "1b26fabe51b84722d0db4aaf3c180eab.jpg"],
    ["Full-Pattern-SFE-05", "full-pattern-sfe-05", "full-pattern", "9016f5036bf819073d233c9875c79cea.jpg"],
    ["Full-Pattern-SFE-06", "full-pattern-sfe-06", "full-pattern", "c72cb8418586b2201cc78e443d5b95a2.jpg"],
    ["Snowflakes-Effect-01", "snowflakes-effect-01", "snowflakes-effect", "c4cf22fb3d12c7bd65b861e6d0d947c3.jpg"],
    ["Snowflakes-Effect-02", "snowflakes-effect-02", "snowflakes-effect", "67ae4534ee3bce27c26b1c343d3c5c77.jpg"],
    ["Snowflakes-Effect-03", "snowflakes-effect-03", "snowflakes-effect", "7041e929cc1db4dea25ed8c102c7c2bb.jpg"],
    ["Snowflakes-Effect-04", "snowflakes-effect-04", "snowflakes-effect", "9ad4d6274018ef03f4e32676ef32ba93.jpg"],
    ["Snowflakes-Effect-05", "snowflakes-effect-05", "snowflakes-effect", "fd0787cfc6e81f77932834dbf3fe0134.jpg"],
    ["Snowflakes-Effect-06", "snowflakes-effect-06", "snowflakes-effect", "13b96fdf5e78ae78916e3b0f30a0edd0.jpg"],
    ["Snowflakes-Effect-07", "snowflakes-effect-07", "snowflakes-effect", "0d29dbcb7370d6a88257119fed0b907f.jpg"],
    ["Snowflakes-Effect-08", "snowflakes-effect-08", "snowflakes-effect", "404c0efa1a0fa00819c07d66c6ff2a83.jpg"],
    ["Snowflakes-Effect-09", "snowflakes-effect-09", "snowflakes-effect", "33d8708984619138e317d851de2ab845.jpg"],
    ["Snowflakes-Effect-10", "snowflakes-effect-10", "snowflakes-effect", "26c30acfad37fb2f4a4611e3047835ec.jpg"],
    ["Snowflakes-Effect-11", "snowflakes-effect-11", "snowflakes-effect", "65043534ecd767d726c7586e6359db1a.jpg"],
    ["Snowflakes-Effect-12", "snowflakes-effect-12", "snowflakes-effect", "ef838185a85befb4311565068a79021e.jpg"],
    ["Wide-01", "wide-01", "wide", "d18388f5f651a79c53d0b283cc7e40c7.jpg"],
    ["Wide-02", "wide-02", "wide", "85776ba13c136ea474b1b26af2bfe0ae.jpg"],
    ["Wide-03", "wide-03", "wide", "80b8856f5c994a154ac379c2ab2a74e9.jpg"],
    ["Wide-04", "wide-04", "wide", "90616e99c30ef8a97dca4ba2283353cc.jpg"],
    ["Wide-05", "wide-05", "wide", "5a578ccbd0e68308d3822127458bc703.jpg"],
    ["Wide-06", "wide-06", "wide", "98e424be926e7e9f2c599471bed0d4fc.jpg"],
    ["SM-01", "sm-01", "sm", "a830fd37580b1be673b11e4b6d50dd2e.jpg"],
    ["SM-02", "sm-02", "sm", "09975cda6e795ab397f0e72fa97543a0.jpg"],
    ["SM-03", "sm-03", "sm", "5566f518305726d9e36bfbac8a9e7a2c.jpg"],
    ["SM-04", "sm-04", "sm", "3874ddeb7bb63db9aced11f083ecc1db.jpg"],
    ["SM-05", "sm-05", "sm", "2d4b4ab5107aefa6aa9e98d4c3ca902f.jpg"],
    ["SM-06", "sm-06", "sm", "074a8066cbaefe364c6684da8cea4d1f.jpg"],
    ["SM-07", "sm-07", "sm", "b40578fe8183972e2e5d31e1b79aebdd.jpg"],
    ["SM-08", "sm-08", "sm", "6e0fbd1849ee88389f1e05a52da15b37.jpg"],
    ["SM-09", "sm-09", "sm", "54bd40d4040f083d83839c0ee87b89eb.jpg"],
    ["Card-01-MV", "card-01-mv", "card", "4d6bfc59fe82e9a88cb90c9d836205ac.jpg"],
    ["Card-02-MV", "card-02-mv", "card", "20bcc6ffb7be8640ee970b7d7fa505ec.jpg"],
    ["Card-03-MV", "card-03-mv", "card", "0c722924cffbdeaaae9a7632cb61ff76.jpg"],
    ["Card-04-MV-Full-Dark", "card-04-mv-full-dark", "card", "b2bf419b6b9e11e5f2baaf1c6c83e49f.jpg", "Full Dark Mode • Kontras Mewah"],
    ["Card-05-MV-Full-Dark", "card-05-mv-full-dark", "card", "023e00ad79f710c0e0e074aed32735a1.jpg", "Full Dark Mode • Elegan Malam"],
    ["Card-06-MV-Full-Dark", "card-06-mv-full-dark", "card", "c8bb248964857aa2f6bbc0613fa3b00d.jpg", "Full Dark Mode • Minimalis Premium"],
    ["Boxed-01-MV", "boxed-01-mv", "boxed", "2a5743673f4c6ae82f47a75ce38480e3.jpg"],
    ["Boxed-02-MV", "boxed-02-mv", "boxed", "1fc41c34c12e0f195e50b64900b4df46.jpg"],
    ["Boxed-03-MV", "boxed-03-mv", "boxed", "5cb85d5f3566b54a216dc8cbedba37cd.jpg"],
    ["Boxed-04-MV", "boxed-04-mv", "boxed", "ede941837ec12970af5fe263decd3246.jpg"],
    ["Boxed-05-MV", "boxed-05-mv", "boxed", "676a1fa5a5a9ef8fa3590d4cebaf5029.jpg"],
    ["Boxed-06-MV", "boxed-06-mv", "boxed", "1caedef82d16cb5580c7a9f04af9d7e1.jpg"],
    ["Frame-01", "frame-01", "frame", "65907e80956a511623a05609b2b8c072.jpg"],
    ["Frame-02", "frame-02", "frame", "904191de3645e837a66a60be12dca5c9.jpg"],
    ["Frame-03", "frame-03", "frame", "ea7d41536bf26bfd0c163280156ee314.jpg"],
    ["Frame-04", "frame-04", "frame", "200d2c600aed60b673628f06a82b336c.jpg"],
    ["Frame-05", "frame-05", "frame", "b727856ece3ab310f46eb476a01c5116.jpg"],
    ["Frame-06", "frame-06", "frame", "9bec6d252ffa33df69f5b4ce3ada6981.jpg"],
    ["Frame-07", "frame-07", "frame", "26559c85e8dbd49b21778288cb44fb33.jpg"],
    ["Frame-08", "frame-08", "frame", "be6e89ac0e10ea43020bc7b9b0f0f0f3.jpg"],
    ["Frame-09", "frame-09", "frame", "4667a63ba4f3e5b42fedf8d02af9af1c.jpg"],
    ["Simple-Corner-01", "simple-corner-01", "simple-corner", "e3e5265cb5e847d5826886d2cc779d2c.jpg"],
    ["Simple-Corner-02", "simple-corner-02", "simple-corner", "2d2f8db878fd0b0654b1c0b1faf1a274.jpg"],
    ["Simple-Corner-03", "simple-corner-03", "simple-corner", "c71e83d724da1f568ff4c81bdf14c83e.jpg"],
    ["Simple-Corner-04", "simple-corner-04", "simple-corner", "22b16af8a73984d868123b2a35b49e43.jpg"],
    ["Simple-Corner-05", "simple-corner-05", "simple-corner", "076b1f35161b829fc3311d63dc6b8c8b.jpg"],
    ["Simple-Corner-06", "simple-corner-06", "simple-corner", "555eac8eaeac13a7fb6bbff19c760a48.jpg"],
  ];

  const FEATURED_SLUGS = new Set([
    "sunda-01",
    "jawa-01",
    "minang-01",
    "psh-01",
    "autoplay-floral-dance-01",
    "card-04-mv-full-dark",
  ]);

  function buildOrderUrl(themeName, demoUrl) {
    const message =
      "Halo *" +
      BRAND_NAME +
      "*, saya tertarik memesan undangan digital tema *" +
      themeName +
      "*.\n\nLink demo: " +
      demoUrl;
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  }

  function buildGeneralWaUrl(customText) {
    const message =
      customText ||
      "Halo *" +
        BRAND_NAME +
        "*, saya tertarik konsultasi undangan digital dari katalog:\n\n" +
        CATALOG_URL;
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  }

  const THEMES = RAW_THEMES.map(function (item, idx) {
    const name = item[0];
    const slug = item[1];
    const category = item[2];
    const imageFile = item[3];
    const meta = CATEGORY_META[category];
    const demoUrl =
      "https://app.smstory.id/pilihan-tema/" + slug + "?sr=" + RESELLER_SLUG;
    const imageUrl =
      "https://app.smstory.id/assets/uploads/template/" + imageFile;

    return {
      index: idx + 1,
      name: name,
      slug: slug,
      category: category,
      categoryLabel: meta.label,
      friendlyCategory: meta.friendlyName,
      collection: meta.collection,
      hint: item[4] || meta.subtitle,
      isFeatured: FEATURED_SLUGS.has(slug),
      isDark: slug.includes("full-dark"),
      imageUrl: imageUrl,
      demoUrl: demoUrl,
      orderUrl: buildOrderUrl(name, demoUrl),
    };
  });

  const FEATURES = [
    {
      title: "Responsif untuk Ponsel",
      desc: "Tampilan undangan otomatis menyesuaikan layar HP & desktop agar nyaman dibaca tamu.",
      icon: "phone",
    },
    {
      title: "RSVP Otomatis & QR",
      desc: "Konfirmasi kehadiran tamu otomatis plus check-in QR Code cepat di lokasi acara.",
      icon: "qr",
    },
    {
      title: "Navigasi Google Maps",
      desc: "Penunjuk arah Google Maps akurat agar tamu langsung sampai ke lokasi acara.",
      icon: "map",
    },
    {
      title: "Amplop Digital / QRIS",
      desc: "Kirim hadiah cashless praktis melalui transfer rekening bank maupun scan QRIS.",
      icon: "gift",
    },
    {
      title: "Galeri Foto Pre-Wedding",
      desc: "Tampilkan koleksi foto pre-wedding dan video momen spesial dengan kualitas tajam.",
      icon: "image",
    },
    {
      title: "Hitung Mundur Acara",
      desc: "Countdown otomatis menuju waktu akad nikah dan resepsi secara real-time.",
      icon: "clock",
    },
    {
      title: "Musik Latar Pilihan",
      desc: "Bebas request lagu latar romantis yang mengiringi tamu saat membuka undangan.",
      icon: "music",
    },
    {
      title: "Informasi Pengantin",
      desc: "Profil lengkap kedua mempelai, nama orang tua, serta susunan acara & dresscode.",
      icon: "heart",
    },
    {
      title: "Love Story Timeline",
      desc: "Ceritakan perjalanan kisah cinta Anda dari awal bertemu hingga menuju pelaminan.",
      icon: "book",
    },
    {
      title: "Ucapan & Doa Restu",
      desc: "Kolom buku tamu interaktif untuk menampung doa restu dari sahabat dan keluarga.",
      icon: "message",
    },
    {
      title: "Nama Tamu Unlimited",
      desc: "Buat link personal dengan nama setiap tamu tanpa batas jumlah & fitur kirim otomatis.",
      icon: "users",
    },
    {
      title: "Livestreaming Acara",
      desc: "Tautkan siaran langsung bagi kerabat jauh yang berhalangan hadir di lokasi.",
      icon: "video",
    },
  ];

  const PACKAGES = [
    {
      id: "video",
      badge: "Media Sosial Ready",
      title: "Undangan Video Animasi",
      price: "Rp70.000 – Rp90.000",
      turnaround: "Pengerjaan 1–2 Hari",
      desc: "Video undangan praktis untuk disebar ke WhatsApp Story, Reels, & TikTok dengan pilihan tema adat lengkap.",
      highlights: [
        "Pilihan tema adat lengkap: Jawa, Sunda, Minang, & Bali",
        "Tersedia juga gaya modern, floral, & islami",
        "Format video jernih siap bagikan ke seluruh media sosial",
        "Proses pengerjaan cepat 1 hingga 2 hari",
      ],
      ctaLabel: "Lihat Katalog Video ↗",
      ctaHref: VIDEO_CATALOG_URL,
      secondaryLabel: "Pesan Video via WA",
      secondaryHref: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya ingin pesan Undangan Video Animasi (Rp70.000 - Rp90.000)."
      ),
      featured: false,
    },
    {
      id: "web-reguler",
      badge: "Paling Populer",
      title: "Undangan Website Reguler",
      price: "Mulai Rp80.000",
      turnaround: "Pengerjaan 1–2 Hari",
      desc: "Undangan berbasis tautan responsif untuk ponsel dengan seluruh fitur modern & masa aktif selamanya.",
      highlights: [
        "120+ pilihan tema adat, floral, minimalis, & dark",
        "RSVP otomatis, Google Maps, & Amplop Digital / QRIS",
        "Galeri foto pre-wedding, countdown acara, & musik latar",
        "Nama tamu unlimited + tanpa biaya tambahan lagi",
      ],
      ctaLabel: "Pilih Tema Website",
      ctaHref: "#katalog",
      secondaryLabel: "Pesan Paket Reguler",
      secondaryHref: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya ingin pesan Undangan Digital Website Paket Reguler (Mulai Rp80.000)."
      ),
      featured: true,
    },
    {
      id: "web-ekspres",
      badge: "Prioritas Cepat",
      title: "Undangan Web Kilat / Ekspres",
      price: "Hingga Rp150.000",
      turnaround: "Prioritas Kilat 1–2 Hari",
      desc: "Solusi untuk jadwal acara mendesak dengan antrean prioritas dan pendampingan penuh hingga siap sebar.",
      highlights: [
        "Antrean prioritas pengerjaan ekspres",
        "Semua fitur lengkap Paket Reguler termasuk QRIS & RSVP",
        "Bantuan input data tamu & konsultasi konsep prioritas",
        "Tersedia opsi tambahan Custom Domain & Filter IG",
      ],
      ctaLabel: "Pilih Tema Website",
      ctaHref: "#katalog",
      secondaryLabel: "Konsultasi Paket Kilat via WA",
      secondaryHref: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya butuh Undangan Digital Website Paket Kilat/Ekspres (Hingga Rp150.000)."
      ),
      featured: false,
    },
  ];

  const PRINTING_SERVICES = [
    {
      tag: "Media Promosi & Kantor",
      title: "Brosur, Flyer, Poster, Kartu Nama & Buku",
      desc: "Melayani cetak offset & digital printing untuk brosur, flyer, poster, kartu nama profesional, serta berbagai jenis buku (cover maupun isi).",
      items: ["Brosur & Flyer", "Poster & Kartu Nama", "Cetak Buku (Cover & Isi)"],
      ctaLabel: "Tanya Harga Cetak Promosi",
      href: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya ingin konsultasi cetak Media Promosi & Kantor (brosur/flyer/poster/kartu nama/buku)."
      ),
    },
    {
      tag: "Kemasan Produk (Packaging)",
      title: "Dus & Kemasan Produk Khusus UMKM",
      desc: "Jasa cetak kemasan atau dus produk custom untuk memperkuat branding serta menaikkan daya tarik produk usaha UMKM Anda.",
      items: ["Dus Makanan & Minuman", "Box Packaging UMKM", "Custom Ukuran & Desain"],
      ctaLabel: "Konsultasi Kemasan UMKM",
      href: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya ingin tanya jasa cetak Kemasan / Dus Produk UMKM."
      ),
    },
    {
      tag: "Undangan Cetak Eksklusif",
      title: "Undangan Pernikahan Fisik Premium",
      desc: "Pembuatan undangan pernikahan cetak dengan berbagai pilihan ketebalan dan jenis kertas elegan seperti Art Paper dan Art Carton.",
      items: ["Kertas Art Paper", "Art Carton Tebal", "Bisa Padukan dengan Undangan Web"],
      ctaLabel: "Lihat Contoh & Kertas",
      href: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya tertarik pesan Undangan Cetak Eksklusif (Art Paper / Art Carton)."
      ),
    },
    {
      tag: "Event, Branding & Souvenir",
      title: "Banner, Bendera, Lanyard & Paket Souvenir",
      desc: "Kebutuhan perlengkapan event, organisasi, kantor, dan pernikahan mulai dari spanduk/banner, bendera, lanyard, hingga berbagai paket souvenir.",
      items: ["Banner & Spanduk", "Bendera & Lanyard", "Berbagai Paket Souvenir"],
      ctaLabel: "Pesan Kebutuhan Event",
      href: buildGeneralWaUrl(
        "Halo *" +
          BRAND_NAME +
          "*, saya ingin tanya cetak Banner, Bendera, Lanyard, atau Paket Souvenir."
      ),
    },
  ];

  const EXTRA_SERVICES = [
    {
      title: "Filter Instagram Acara",
      desc: "Filter IG eksklusif bertema pernikahan Anda untuk meramaikan unggahan Story tamu.",
      ctaLabel: "Tanya Admin",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya ingin tanya paket Filter IG pernikahan."
      ),
      external: true,
    },
    {
      title: "Custom Domain (.com / .id)",
      desc: "Link undangan makin personal & mudah diingat dengan nama domain pilihan sendiri.",
      ctaLabel: "Cek Ketersediaan",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya ingin tanya layanan Custom Domain undangan digital."
      ),
      external: true,
    },
    {
      title: "Custom Desain Eksklusif",
      desc: "Ingin konsep warna, ilustrasi, atau tata letak khusus di luar template? Tim kami siap bantu.",
      ctaLabel: "Konsultasi Desain",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya ingin konsultasi layanan Custom Desain undangan."
      ),
      external: true,
    },
  ];

  const ORDER_STEPS = [
    {
      step: "01",
      title: "Pilih Layanan & Tema",
      desc: "Pilih undangan web (mulai Rp80rb), video adat (mulai Rp70rb), atau cetak fisik, lalu coba demo temanya.",
    },
    {
      step: "02",
      title: "Konsultasi & Kirim Data",
      desc: "Hubungi admin via WhatsApp (atau kirim daftar Favorit Anda) untuk konfirmasi paket reguler/kilat dan kirim materi.",
    },
    {
      step: "03",
      title: "Selesai Cepat 1–2 Hari",
      desc: "Pesanan undangan digital diproses cepat dalam 1–2 hari kerja hingga rapi, siap revisi ringan & langsung sebar.",
    },
  ];

  const FAQS = [
    {
      q: "Berapa harga Undangan Digital Website & berapa lama pengerjaannya?",
      a: "Undangan Digital Website tersedia mulai dari Rp80.000 (paket reguler) hingga Rp150.000 (paket kilat/ekspres) dengan proses pengerjaan cepat sekitar 1 hingga 2 hari dan masa aktif berlaku selamanya.",
    },
    {
      q: "Apakah tersedia Undangan Video Animasi & tema adat apa saja yang ada?",
      a: "Ya! Undangan Video Animasi dibanderol mulai Rp70.000 hingga Rp90.000 dengan waktu pengerjaan 1–2 hari. Pilihan tema adatnya lengkap, termasuk Jawa, Sunda, Minang, dan Bali, sehingga siap langsung disebar ke media sosial.",
    },
    {
      q: "Fitur apa saja yang sudah termasuk pada Undangan Website?",
      a: "Undangan web responsif untuk ponsel ini sudah dilengkapi RSVP otomatis, navigasi Google Maps, amplop digital/QRIS, galeri foto pre-wedding, hitung mundur acara, musik latar, serta nama tamu unlimited.",
    },
    {
      q: "Di mana lokasi gerai PHONO PRINT TEGAL & apakah melayani luar daerah?",
      a: "Gerai kami beralamat di Gg. Kenanga No.20, RT.004/RW.001, Wangandawa, Kec. Talang, Kabupaten Tegal, Jawa Tengah 52193. Kami juga melayani percetakan offset/digital printing (brosur, flyer, poster, kartu nama, buku, kemasan UMKM, undangan Art Paper/Art Carton, banner, bendera, lanyard, souvenir) serta pesanan online undangan digital ke seluruh Indonesia.",
    },
  ];

  const DOCUMENTATION_GALLERY = [
    {
      id: "studio-toko",
      category: "Profil Gerai & Studio",
      readTime: "Artikel Studio",
      title: "Mengenal Gerai Percetakan & Studio Undangan PHONO PRINT TEGAL",
      desc: "Berlokasi di Gg. Kenanga No.20, Wangandawa, Kec. Talang, Kab. Tegal — tempat konsultasi desain undangan digital, cetak fisik, pemilihan kertas, & kebutuhan UMKM.",
      specs: ["Wangandawa, Kec. Talang, Tegal", "Offset & Digital Printing", "Konsultasi Desain Langsung"],
      article: [
        "PHONO PRINT TEGAL hadir sebagai mitra cetak terpadu yang berlokasi di Gg. Kenanga No.20, RT.004/RW.001, Wangandawa, Kec. Talang, Kabupaten Tegal, Jawa Tengah 52193. Di gerai ini, calon pengantin, panitia acara, sekolah, hingga pelaku UMKM dapat berkonsultasi langsung dengan tim desain sebelum proses cetak maupun pembuatan undangan digital dimulai.",
        "Seluruh kebutuhan mulai dari pemilihan sampel kertas berwarna, pengecekan tata letak buku/brosur, hingga cetak cepat menggunakan perangkat produksi di tempat ditangani secara terstruktur agar hasil warna konsisten dan waktu pengerjaan tetap terjaga.",
        "Selain melayani kunjungan langsung di gerai Wangandawa, pemesanan undangan website (Rp80.000–Rp150.000), undangan video adat (Rp70.000–Rp90.000), hingga cetak fisik juga dapat dikonsultasikan secara online melalui WhatsApp untuk pengiriman ke seluruh Indonesia.",
      ],
      imageUrl: "assets/docs/studio-toko.jpg",
      isWide: true,
      ctaLabel: "Lihat Lokasi di Google ↗",
      href: BRAND.googleDocsUrl,
    },
    {
      id: "undangan-cetak",
      category: "Undangan Cetak Eksklusif",
      readTime: "Studi Produksi",
      title: "Produksi Undangan Pernikahan Cetak Floral — Presisi Tata Letak & Finishing",
      desc: "Hasil cetak undangan fisik rapi dengan pilihan ketebalan kertas Art Paper & Art Carton serta layout siap tulis nama tamu.",
      specs: ["Art Paper / Art Carton", "Cetak Full Color Tajam", "Bisa Padukan Undangan Web"],
      article: [
        "Undangan pernikahan fisik masih menjadi pilihan utama untuk menghormati tamu keluarga besar dan kerabat terdekat. Pada proyek undangan bertema floral lembut seperti seri Bayu & Anggun, setiap detail bingkai bunga pastel dan tipografi disiapkan langsung dari layout digital sebelum naik cetak.",
        "Pelanggan dapat memilih variasi ketebalan serta karakter kertas seperti Art Paper yang halus mengilap maupun Art Carton yang lebih tebal dan kokoh, lengkap dengan area kolom nama tamu yang rapi agar mudah dibagikan.",
        "Banyak pasangan di PHONO PRINT TEGAL juga memadukan undangan cetak fisik untuk tamu prioritas dengan Undangan Digital Website (mulai Rp80.000, selesai 1–2 hari) agar tamu luar kota tetap mudah mengakses peta Google Maps, jadwal hitung mundur, serta RSVP online.",
      ],
      imageUrl: "assets/docs/undangan-cetak.jpg",
      isWide: false,
      ctaLabel: "Tanya Undangan Cetak",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya tertarik pesan Undangan Pernikahan Cetak (Art Paper / Art Carton) seperti di dokumentasi."
      ),
    },
    {
      id: "lanyard-idcard",
      category: "Event & Organisasi",
      readTime: "Studi Produksi",
      title: "Paket Produksi Lanyard Full-Color & ID Card Panitia Acara",
      desc: "Cetak tali lanyard gradasi warna beserta ID card panitia untuk kampus, komunitas, seminar, dan kebutuhan kantor.",
      specs: ["Cetak Tali Lanyard Custom", "Stopper & Kait Logam", "ID Card + Holder Bening"],
      article: [
        "Kebutuhan identitas panitia dalam acara kampus dan komunitas menuntut hasil cetak yang kuat sekaligus seragam. Dalam dokumentasi produksi acara BEM FISIP UPS Tegal dan Tamasya Budaya, lanyard dicetak full-color dengan tulisan tajam dan motif gradasi yang tidak mudah pudar.",
        "Setiap tali dilengkapi pengait besi dan stopper hitam agar nyaman dipakai sepanjang kegiatan, lalu dipasangkan dengan ID Card panitia lengkap beserta casing pelindung bening.",
        "Paket Lanyard dan ID Card ini dapat dipesan menyesuaikan warna identitas organisasi, jumlah panitia, hingga kebutuhan mendesak menjelang hari pelaksanaan acara.",
      ],
      imageUrl: "assets/docs/lanyard-idcard.jpg",
      isWide: false,
      ctaLabel: "Pesan Lanyard & ID Card",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya ingin konsultasi cetak paket Lanyard & ID Card custom."
      ),
    },
    {
      id: "souvenir-ganci",
      category: "Paket Souvenir",
      readTime: "Studi Produksi",
      title: "Produksi Souvenir Gantungan Kunci & Pin Lengkap dengan Kartu Kemasan",
      desc: "Souvenir gantungan kunci/pin custom untuk acara kelulusan, seminar, dan pernikahan lengkap dengan backing card dalam plastik rapi.",
      specs: ["Gantungan Kunci / Pin Custom", "Backing Card Full Print", "Sudah Kemas Plastik Satuan"],
      article: [
        "Souvenir kecil akan terasa jauh lebih berkesan ketika dikemas rapi dengan identitas acara yang jelas. Pada produksi souvenir acara Muwadda'ah 25, setiap gantungan kunci bulat berlogo dipasangkan dengan kartu alas (backing card) cetak full-color bertema senada.",
        "Seluruh unit langsung dikemas satuan menggunakan plastik bening sehingga panitia atau tuan rumah tidak perlu repot membungkus ulang dan bisa langsung membagikannya kepada peserta atau tamu undangan.",
        "Konsep kemasan rapi seperti ini cocok untuk acara perpisahan sekolah/pesantren, seminar, komunitas, maupun souvenir pernikahan.",
      ],
      imageUrl: "assets/docs/souvenir-ganci.jpg",
      isWide: false,
      ctaLabel: "Tanya Paket Souvenir",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya tertarik pesan Paket Souvenir gantungan kunci / pin lengkap kemasan seperti di dokumentasi."
      ),
    },
    {
      id: "kipas-promosi",
      category: "Media Promosi",
      readTime: "Studi Produksi",
      title: "Kipas Promosi Custom Dua Sisi — Media Iklan Fungsional untuk Sekolah & UMKM",
      desc: "Cetak kipas promosi full-color dengan gagang kokoh untuk kampanye SPMB/PPDB sekolah, branding UMKM, dan event luar ruang.",
      specs: ["Cetak Full Color Bolak-Balik", "Gagang Plastik Kuat", "Cocok untuk PPDB & UMKM"],
      article: [
        "Dibandingkan selebaran kertas biasa yang sering langsung dilipat atau terbuang, kipas promosi jauh lebih awet karena benar-benar dipakai oleh penerimanya di acara terbuka. Pada dokumentasi produksi SPMB SMP Tahfidz Qur'an Al Amin Dukuhturi, informasi pendaftaran, program unggulan, alamat, hingga kontak WhatsApp dicetak jelas di kedua sisi kipas.",
        "Dengan warna cetak yang cerah dan potongan bundar yang presisi di gagang plastik putih, pesan promosi sekolah maupun produk UMKM tetap terbaca setiap kali kipas digunakan.",
        "Selain kipas promosi, divisi Media Promosi & Kantor PHONO PRINT TEGAL juga melayani cetak brosur, flyer, poster, kartu nama, banner, serta buku cover dan isi.",
      ],
      imageUrl: "assets/docs/kipas-promosi.jpg",
      isWide: false,
      ctaLabel: "Pesan Media Promosi",
      href: buildGeneralWaUrl(
        "Halo *" + BRAND_NAME + "*, saya ingin pesan media promosi cetak (kipas promosi / brosur / flyer)."
      ),
    },
  ];

  return {
    BRAND: BRAND,
    COLLECTIONS: COLLECTIONS,
    CATEGORY_META: CATEGORY_META,
    THEMES: THEMES,
    FEATURES: FEATURES,
    PACKAGES: PACKAGES,
    PRINTING_SERVICES: PRINTING_SERVICES,
    DOCUMENTATION_GALLERY: DOCUMENTATION_GALLERY,
    EXTRA_SERVICES: EXTRA_SERVICES,
    ORDER_STEPS: ORDER_STEPS,
    FAQS: FAQS,
    buildGeneralWaUrl: buildGeneralWaUrl,
  };
})();
