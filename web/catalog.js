/**
 * Global coin calibration list (GBP -> EUR -> USD -> World),
 * sector-filtered soil & granular material catalog, and practical field insights.
 */

export const COIN_GROUPS = [
  {
    label: "GBP — British Pound Coins (UK)",
    items: [
      { id: "gbp_1", label: "£1 Coin (23.43 mm)", mm: 23.43 },
      { id: "gbp_2", label: "£2 Coin (28.40 mm)", mm: 28.4 },
      { id: "gbp_50p", label: "50p Coin (27.30 mm)", mm: 27.3 },
      { id: "gbp_20p", label: "20p Coin (21.40 mm)", mm: 21.4 },
      { id: "gbp_10p", label: "10p Coin (24.50 mm)", mm: 24.5 },
      { id: "gbp_5p", label: "5p Coin (18.00 mm)", mm: 18.0 },
      { id: "gbp_2p", label: "2p Coin (25.91 mm)", mm: 25.91 },
      { id: "gbp_1p", label: "1p Coin (20.32 mm)", mm: 20.32 },
    ],
  },
  {
    label: "EUR — Euro Coins (Eurozone)",
    items: [
      { id: "eur_2", label: "€2 Coin (25.75 mm)", mm: 25.75 },
      { id: "eur_1", label: "€1 Coin (23.25 mm)", mm: 23.25 },
      { id: "eur_50c", label: "€0.50 / 50 Cent (24.25 mm)", mm: 24.25 },
      { id: "eur_20c", label: "€0.20 / 20 Cent (22.25 mm)", mm: 22.25 },
      { id: "eur_10c", label: "€0.10 / 10 Cent (19.75 mm)", mm: 19.75 },
      { id: "eur_5c", label: "€0.05 / 5 Cent (21.25 mm)", mm: 21.25 },
    ],
  },
  {
    label: "USD — US Dollar Coins (United States)",
    items: [
      { id: "usd_quarter", label: "US Quarter $0.25 (24.26 mm)", mm: 24.26 },
      { id: "usd_dime", label: "US Dime $0.10 (17.91 mm)", mm: 17.91 },
      { id: "usd_nickel", label: "US Nickel $0.05 (21.21 mm)", mm: 21.21 },
      { id: "usd_penny", label: "US Penny $0.01 (19.05 mm)", mm: 19.05 },
      { id: "usd_half", label: "US Half Dollar $0.50 (30.61 mm)", mm: 30.61 },
      { id: "usd_dollar", label: "US Dollar Coin $1 (26.49 mm)", mm: 26.49 },
    ],
  },
  {
    label: "Other Widely Used World Coins",
    items: [
      { id: "cad_2", label: "CAD Canada $2 Toonie (28.00 mm)", mm: 28.0 },
      { id: "cad_1", label: "CAD Canada $1 Loonie (26.50 mm)", mm: 26.5 },
      { id: "cad_25c", label: "CAD Canada 25¢ Quarter (23.88 mm)", mm: 23.88 },
      { id: "aud_1", label: "AUD Australia $1 Coin (25.00 mm)", mm: 25.0 },
      { id: "aud_2", label: "AUD Australia $2 Coin (20.50 mm)", mm: 20.5 },
      { id: "aud_50c", label: "AUD Australia 50¢ Coin (31.65 mm)", mm: 31.65 },
      { id: "cny_1", label: "CNY China ¥1 Yuan (22.25 mm, 2019+)", mm: 22.25 },
      { id: "cny_1_old", label: "CNY China ¥1 Yuan (25.00 mm, pre-2019)", mm: 25.0 },
      { id: "cny_05", label: "CNY China ¥0.50 / 5 Jiao (20.50 mm)", mm: 20.5 },
      { id: "jpy_500", label: "JPY Japan ¥500 Yen (26.50 mm)", mm: 26.5 },
      { id: "jpy_100", label: "JPY Japan ¥100 Yen (22.60 mm)", mm: 22.6 },
      { id: "jpy_10", label: "JPY Japan ¥10 Yen (23.50 mm)", mm: 23.5 },
      { id: "inr_10", label: "INR India ₹10 Rupee (27.00 mm)", mm: 27.0 },
      { id: "inr_5", label: "INR India ₹5 Rupee (23.00 mm)", mm: 23.0 },
      { id: "inr_2", label: "INR India ₹2 Rupee (25.00 mm)", mm: 25.0 },
      { id: "inr_1", label: "INR India ₹1 Rupee (21.93 mm)", mm: 21.93 },
      { id: "idr_1000", label: "IDR Indonesia Rp 1000 (24.10 mm)", mm: 24.1 },
      { id: "idr_500", label: "IDR Indonesia Rp 500 (27.00 mm)", mm: 27.0 },
      { id: "rub_10", label: "RUB Russia 10 Rubles (22.00 mm)", mm: 22.0 },
      { id: "rub_5", label: "RUB Russia 5 Rubles (25.00 mm)", mm: 25.0 },
      { id: "rub_2", label: "RUB Russia 2 Rubles (23.00 mm)", mm: 23.0 },
      { id: "brl_1", label: "BRL Brazil R$1 Real (27.00 mm)", mm: 27.0 },
      { id: "brl_50c", label: "BRL Brazil 50 Centavos (23.00 mm)", mm: 23.0 },
      { id: "cop_1000", label: "COP Colombia $1000 Peso (26.70 mm)", mm: 26.7 },
      { id: "cop_500", label: "COP Colombia $500 Peso (23.70 mm)", mm: 23.7 },
      { id: "ars_10", label: "ARS Argentina $10 Peso (24.50 mm)", mm: 24.5 },
      { id: "ars_5", label: "ARS Argentina $5 Peso (23.00 mm)", mm: 23.0 },
      { id: "mxn_10", label: "MXN Mexico $10 Peso (28.00 mm)", mm: 28.0 },
      { id: "mxn_5", label: "MXN Mexico $5 Peso (25.50 mm)", mm: 25.5 },
      { id: "ngn_2", label: "NGN Nigeria ₦2 Naira (26.00 mm)", mm: 26.0 },
      { id: "ngn_1", label: "NGN Nigeria ₦1 Naira (21.50 mm)", mm: 21.5 },
      { id: "egp_1", label: "EGP Egypt 1 Pound (25.00 mm)", mm: 25.0 },
      { id: "egp_50p", label: "EGP Egypt 50 Piastres (23.00 mm)", mm: 23.0 },
      { id: "sar_2", label: "SAR Saudi Arabia 2 Riyals (25.50 mm)", mm: 25.5 },
      { id: "sar_1", label: "SAR Saudi Arabia 1 Riyal (23.00 mm)", mm: 23.0 },
      { id: "vnd_5000", label: "VND Vietnam 5000 Đồng (25.50 mm)", mm: 25.5 },
      { id: "vnd_1000", label: "VND Vietnam 1000 Đồng (19.00 mm)", mm: 19.0 },
      { id: "php_10", label: "PHP Philippines ₱10 Peso (27.00 mm)", mm: 27.0 },
      { id: "php_5", label: "PHP Philippines ₱5 Peso (25.00 mm)", mm: 25.0 },
      { id: "php_1", label: "PHP Philippines ₱1 Peso (23.00 mm)", mm: 23.0 },
      { id: "chf_5", label: "CHF Switzerland 5 Francs (31.45 mm)", mm: 31.45 },
      { id: "chf_1", label: "CHF Switzerland 1 Franc (23.20 mm)", mm: 23.2 },
      { id: "krw_500", label: "KRW South Korea ₩500 Won (26.50 mm)", mm: 26.5 },
      { id: "krw_100", label: "KRW South Korea ₩100 Won (24.00 mm)", mm: 24.0 },
      { id: "zar_5", label: "ZAR South Africa R5 Rand (26.00 mm)", mm: 26.0 },
      { id: "try_1", label: "TRY Turkey 1 Lira (26.15 mm)", mm: 26.15 },
    ],
  },
];

export const MATERIAL_CATALOG = [
  // ── Agriculture, Farming & Fertilisers ──────────────────────────────────
  {
    name: "Granular Sulphur (90% / Bentonite pastilles)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 4.0],
    isNonSoil: true,
    note: "Standard spreader-grade sulphur granules are typically 2–4 mm for even throw width and low dust.",
  },
  {
    name: "Elemental Sulphur (Fine / Micronised)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [0.05, 0.5],
    isNonSoil: true,
    note: "Fine sulphur oxidises faster in soil to lower pH, but creates more dust during spreading.",
  },
  {
    name: "Granular Urea (46-0-0)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 4.0],
    isNonSoil: true,
    note: "Granular urea (2–4 mm) throws wider and resists caking better than prilled urea.",
  },
  {
    name: "Urea Prills",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [1.0, 2.4],
    isNonSoil: true,
    note: "Prilled urea is smaller (1–2.4 mm); excess fines (<1 mm) cause uneven spinner-spreader patterns.",
  },
  {
    name: "NPK Compound Fertiliser (Granular)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 4.0],
    isNonSoil: true,
    note: "Uniform 2–4 mm NPK granules prevent segregation in blended mixes and ensure even field application.",
  },
  {
    name: "Ammonium Nitrate (AN / CAN)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 3.5],
    isNonSoil: true,
    note: "Consistent 2–3.5 mm prills/granules support wide bout widths; broken fines indicate handling wear.",
  },
  {
    name: "DAP / MAP Phosphate Granules",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 4.0],
    isNonSoil: true,
    note: "Typical commercial DAP/MAP sits around 2–4 mm to match bulk-blended potash and urea.",
  },
  {
    name: "Potash — MOP / SOP (Granular)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 4.0],
    isNonSoil: true,
    note: "Granular potash (2–4 mm) blends well with DAP/urea; standard/fine potash is smaller (0.2–1.2 mm).",
  },
  {
    name: "Agricultural Lime (Crushed Limestone)",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [0.1, 2.0],
    isNonSoil: true,
    note: "Finer lime reacts faster to raise soil pH; coarser fractions (>2 mm) act slowly over several years.",
  },
  {
    name: "Pelletised Lime / Gypsum",
    category: "Fertiliser",
    sectors: ["agriculture"],
    typicalD50: [2.0, 4.5],
    isNonSoil: true,
    note: "Pelletised amendments reduce dust and spread cleanly with standard granular spreaders.",
  },
  {
    name: "Biochar / Compost Granules",
    category: "Fertiliser",
    sectors: ["agriculture", "environmental"],
    typicalD50: [1.0, 8.0],
    isNonSoil: true,
    note: "Coarser porous granules improve soil aeration, carbon storage, and moisture retention.",
  },
  {
    name: "Garden Topsoil / Loam",
    category: "Agriculture",
    sectors: ["agriculture"],
    typicalD50: [0.05, 1.0],
    isNonSoil: false,
    note: "Balanced loam blends sand, silt, and clay for good drainage plus nutrient retention.",
  },
  {
    name: "Sandy Loam",
    category: "Agriculture",
    sectors: ["agriculture"],
    typicalD50: [0.1, 0.6],
    isNonSoil: false,
    note: "Warms quickly in spring and drains well; monitor irrigation and nitrogen leaching.",
  },
  {
    name: "Loamy Sand",
    category: "Agriculture",
    sectors: ["agriculture"],
    typicalD50: [0.15, 0.8],
    isNonSoil: false,
    note: "Fast-draining light soil; benefits from split fertiliser applications and organic matter.",
  },
  {
    name: "Silt Loam",
    category: "Agriculture",
    sectors: ["agriculture", "environmental"],
    typicalD50: [0.01, 0.08],
    isNonSoil: false,
    note: "Fertile with high water capacity, but prone to surface crusting and erosion when bare.",
  },
  {
    name: "Clay Loam",
    category: "Agriculture",
    sectors: ["agriculture"],
    typicalD50: [0.005, 0.06],
    isNonSoil: false,
    note: "Holds nutrients and moisture strongly; avoid heavy machinery when wet to prevent compaction.",
  },
  {
    name: "Heavy Clay Soil",
    category: "Agriculture",
    sectors: ["agriculture", "civil"],
    typicalD50: [0.002, 0.02],
    isNonSoil: false,
    note: "Very slow drainage and high shrink-swell potential; requires careful tillage or foundation design.",
  },
  {
    name: "Horticultural Grit",
    category: "Agriculture",
    sectors: ["agriculture"],
    typicalD50: [2.0, 6.0],
    isNonSoil: false,
    note: "Coarse 2–6 mm grit opens up heavy composts and improves root-zone drainage.",
  },

  // ── Civil Engineering & Construction ────────────────────────────────────
  {
    name: "Fine Building / Soft Sand",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [0.1, 0.5],
    isNonSoil: false,
    note: "Fine, smooth sand suited to bricklaying mortar and plastering rather than structural concrete.",
  },
  {
    name: "Sharp / Concrete Sand",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [0.3, 2.0],
    isNonSoil: false,
    note: "Coarser angular grains give higher strength and lower water demand in concrete and paving screeds.",
  },
  {
    name: "Paving / Bedding Grit Sand",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [0.5, 3.0],
    isNonSoil: false,
    note: "Coarse grit sand compacts evenly under block paving while still allowing drainage.",
  },
  {
    name: "Play / Beach Sand",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [0.15, 0.6],
    isNonSoil: false,
    note: "Uniform fine-to-medium sand with very low fines (<5%) drains cleanly.",
  },
  {
    name: "Pea Gravel (10 mm)",
    category: "Construction",
    sectors: ["civil", "environmental"],
    typicalD50: [5.0, 12.0],
    isNonSoil: false,
    note: "Rounded 5–12 mm gravel offers high permeability for pipe bedding and French drains.",
  },
  {
    name: "Drainage Shingle (20 mm)",
    category: "Construction",
    sectors: ["civil", "environmental"],
    typicalD50: [10.0, 25.0],
    isNonSoil: false,
    note: "Open-graded coarse gravel provides rapid drainage around soakaways and retaining walls.",
  },
  {
    name: "Type 1 MOT / Road Sub-base",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [2.0, 20.0],
    isNonSoil: false,
    note: "Well-graded crushed aggregate (high Cu) compacts tightly for high load-bearing road bases.",
  },
  {
    name: "Crushed Limestone Aggregate",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [4.0, 20.0],
    isNonSoil: false,
    note: "Angular crushed rock interlocks under compaction for driveways, pads, and sub-bases.",
  },
  {
    name: "Asphalt / Bitumen Aggregate",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [4.0, 16.0],
    isNonSoil: false,
    note: "Controlled coarse-to-fine grading prevents rutting and cracking in road surfacing.",
  },
  {
    name: "Railway Ballast",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [25.0, 63.0],
    isNonSoil: false,
    note: "Coarse, angular, free-draining stone resists track shifting and prevents water ponding.",
  },
  {
    name: "Structural Foundation Fill (Well-Graded Gravel)",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [4.0, 25.0],
    isNonSoil: false,
    note: "Low-fines, well-graded gravel offers strong load-bearing capacity and minimal settlement.",
  },
  {
    name: "Retaining Wall Backfill (Free-Draining)",
    category: "Construction",
    sectors: ["civil", "environmental"],
    typicalD50: [5.0, 30.0],
    isNonSoil: false,
    note: "Clean coarse backfill (<5% fines) relieves hydrostatic water pressure behind retaining walls.",
  },
  {
    name: "River / Alluvial Gravel",
    category: "Construction",
    sectors: ["civil"],
    typicalD50: [4.0, 32.0],
    isNonSoil: false,
    note: "Naturally rounded gravel drains well but interlocks less tightly than crushed angular rock.",
  },
  {
    name: "Cobbles / Armour Stone",
    category: "Construction",
    sectors: ["civil", "environmental"],
    typicalD50: [63.0, 200.0],
    isNonSoil: false,
    note: "Very coarse stone (>63 mm) for scour protection and embankments; use a wide photo with a tape measure.",
  },

  // ── Environmental & Drainage ────────────────────────────────────────────
  {
    name: "Landfill Liner Clay (Low Permeability)",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.002, 0.03],
    isNonSoil: false,
    note: "High-fines clay (>50% fines) is needed for compacted containment liners to block leachate.",
  },
  {
    name: "Filter Media Sand (Water Treatment)",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.4, 1.2],
    isNonSoil: false,
    note: "Low uniformity coefficient (Cu < 1.6) and minimal fines keep sand filters from clogging.",
  },
  {
    name: "Aquifer / Permeable Remediation Sand",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.2, 1.5],
    isNonSoil: false,
    note: "Clean medium-to-coarse sand has high hydraulic conductivity — contaminants travel quickly through it.",
  },
  {
    name: "Riverbank / Floodplain Silt",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.006, 0.06],
    isNonSoil: false,
    note: "Fine loose silt erodes and washes into waterways easily; vegetated buffer zones help stabilise it.",
  },
  {
    name: "SuDS / Bioretention Soil Mix",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.2, 1.2],
    isNonSoil: false,
    note: "Engineered sandy-loam mix balances fast stormwater infiltration with pollutant filtration.",
  },
  {
    name: "Soakaway / Trench Drainage Stone",
    category: "Environmental",
    sectors: ["environmental", "civil"],
    typicalD50: [10.0, 40.0],
    isNonSoil: false,
    note: "Single-size clean coarse stone maximises void space for rapid stormwater attenuation.",
  },
  {
    name: "Coastal / Dune Erosion Sand",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.15, 0.5],
    isNonSoil: false,
    note: "Fine, uniform wind- and wave-sorted sand shifts readily during storms and high tides.",
  },
  {
    name: "Wetland / Peat-Rich Sediment",
    category: "Environmental",
    sectors: ["environmental"],
    typicalD50: [0.005, 0.1],
    isNonSoil: false,
    note: "Very fine organic-rich sediment holds water tightly and has low bearing strength.",
  },

  // ── Mining, Ceramics, Glass & Energy ────────────────────────────────────
  {
    name: "Silica Sand (Glassmaking Grade)",
    category: "Glass & Ceramics",
    sectors: ["industrial"],
    typicalD50: [0.15, 0.6],
    isNonSoil: false,
    note: "Glass furnaces require tightly graded silica sand (0.15–0.6 mm) for uniform melting without unmelted stones.",
  },
  {
    name: "Foundry / Moulding Sand",
    category: "Manufacturing",
    sectors: ["industrial"],
    typicalD50: [0.15, 0.4],
    isNonSoil: false,
    note: "Narrow grain distribution gives smooth metal castings while allowing mould gases to vent.",
  },
  {
    name: "Ceramic / Brick Clay",
    category: "Glass & Ceramics",
    sectors: ["industrial"],
    typicalD50: [0.002, 0.05],
    isNonSoil: false,
    note: "Clay/silt/sand ratios control drying shrinkage, plasticity, and firing strength.",
  },
  {
    name: "Stoneware / Porcelain Clay Body",
    category: "Glass & Ceramics",
    sectors: ["industrial"],
    typicalD50: [0.002, 0.02],
    isNonSoil: false,
    note: "Ultra-fine clay particles give smooth workability and dense vitrification at high firing temperatures.",
  },
  {
    name: "Grog / Chamotte (Crushed Fired Clay)",
    category: "Glass & Ceramics",
    sectors: ["industrial"],
    typicalD50: [0.2, 2.0],
    isNonSoil: true,
    note: "Added to ceramic clay bodies to reduce drying shrinkage and improve thermal-shock resistance.",
  },
  {
    name: "Crushed Ore (Coarse Mill Feed)",
    category: "Mining",
    sectors: ["industrial"],
    typicalD50: [2.0, 15.0],
    isNonSoil: true,
    note: "Monitoring crushed ore size distribution helps optimise grinding energy and mineral liberation.",
  },
  {
    name: "Crushed Ore (Fine / Tailings)",
    category: "Mining",
    sectors: ["industrial", "environmental"],
    typicalD50: [0.05, 0.5],
    isNonSoil: true,
    note: "Fine tailings settle slowly and affect dewatering and tailings-dam stability.",
  },
  {
    name: "Seabed Sand (Offshore Wind / Cable Scour)",
    category: "Energy",
    sectors: ["industrial", "environmental"],
    typicalD50: [0.1, 1.0],
    isNonSoil: false,
    note: "Fine-to-medium seabed sands are more susceptible to current scour around monopiles and subsea cables.",
  },
  {
    name: "Reservoir Sandstone Grains (Oil, Gas & Geothermal)",
    category: "Energy",
    sectors: ["industrial"],
    typicalD50: [0.1, 0.8],
    isNonSoil: false,
    note: "Coarser, well-sorted sand grains generally correlate with higher porosity and fluid/heat extraction.",
  },
  {
    name: "Frac / Proppant Sand",
    category: "Energy",
    sectors: ["industrial"],
    typicalD50: [0.2, 0.85],
    isNonSoil: false,
    note: "Well-rounded, tightly sorted quartz sand keeps reservoir fractures open under high pressure.",
  },
];

export function getMaterialsForSector(sector = "all") {
  if (!sector || sector === "all") return MATERIAL_CATALOG;
  return MATERIAL_CATALOG.filter((m) => m.sectors.includes(sector));
}

export function findMaterialByName(input) {
  const q = String(input || "").trim().toLowerCase();
  if (!q) return null;
  return (
    MATERIAL_CATALOG.find((m) => m.name.toLowerCase() === q) ||
    MATERIAL_CATALOG.find((m) => m.name.toLowerCase().includes(q)) ||
    null
  );
}

export function getEverydayComparison(d50Mm) {
  if (!Number.isFinite(d50Mm)) return "";
  if (d50Mm < 0.02) return "Everyday scale: finer than flour or talcum powder (microscopic grains).";
  if (d50Mm < 0.063) return "Everyday scale: about the width of a human hair or icing sugar.";
  if (d50Mm < 0.2) return "Everyday scale: similar to fine caster sugar or beach silt.";
  if (d50Mm < 0.5) return "Everyday scale: about the size of table salt crystals.";
  if (d50Mm < 1.0) return "Everyday scale: roughly the size of coarse sea salt or poppy seeds.";
  if (d50Mm < 2.0) return "Everyday scale: about the size of sesame seeds or raw sugar crystals.";
  if (d50Mm < 4.0) return "Everyday scale: roughly the size of fertiliser granules or peppercorns.";
  if (d50Mm < 8.0) return "Everyday scale: about the size of garden peas or aquarium gravel.";
  if (d50Mm < 16.0) return "Everyday scale: roughly the size of chickpeas or hazelnuts.";
  if (d50Mm < 32.0) return "Everyday scale: about the size of marbles or cherries.";
  if (d50Mm < 63.0) return "Everyday scale: roughly the size of walnuts or golf balls.";
  return "Everyday scale: cobble-sized — larger than a tennis ball.";
}

export function evaluateMaterialMatch(summary, material) {
  if (!material) return null;
  const d50 = summary.d50_mm;
  const [lo, hi] = material.typicalD50;
  let status = "Within typical range";
  let tone = "ok";
  if (d50 < lo) {
    status = "Finer than typical";
    tone = "warn";
  } else if (d50 > hi) {
    status = "Coarser than typical";
    tone = "warn";
  }
  const screeningNote = material.isNonSoil
    ? " Visual screening only: AI was trained on natural mineral soils, so verify commercial batches with sieving."
    : "";
  return {
    title: `${material.name} (typical d50: ${lo}–${hi} mm)`,
    status,
    tone,
    note: `Measured d50 is ${d50.toFixed(2)} mm. ${material.note}${screeningNote}`,
  };
}

export function buildFieldInsights(summary, sector = "all", material = null) {
  const { fines_pct: fines, sand_pct: sand, gravel_pct: gravel, cobble_pct: cobble, d50_mm: d50, cu } = summary;
  const coarse = gravel + cobble;
  const items = [];

  const addAg = () => {
    if (material?.category === "Fertiliser") {
      if (fines > 10) {
        items.push({
          tag: "Fertilisers",
          text: `Elevated fine fraction (${fines.toFixed(0)}%) may cause dust and uneven spinner-spreader distribution.`,
        });
      } else if (d50 >= 1.8 && d50 <= 4.5) {
        items.push({
          tag: "Fertilisers",
          text: `Median size (${d50.toFixed(2)} mm) sits in the typical granular spreader range (2–4 mm) for consistent throw width.`,
        });
      } else {
        items.push({
          tag: "Fertilisers",
          text: `Measured d50 (${d50.toFixed(2)} mm) is outside standard 2–4 mm granular spreaders; check spreader calibration.`,
        });
      }
    } else if (fines >= 35) {
      items.push({
        tag: "Agriculture",
        text: "High fines retain water and nutrients well, reducing fertiliser leaching, but risk waterlogging and compaction under heavy machinery.",
      });
    } else if (sand >= 50 && fines < 20) {
      items.push({
        tag: "Agriculture",
        text: "Sand-dominant texture drains fast and warms early, but needs more frequent irrigation and split fertiliser doses to limit leaching.",
      });
    } else {
      items.push({
        tag: "Agriculture",
        text: "Coarse, stony profile drains rapidly with low water-holding capacity; best suited to drainage layers or deep-rooted hardy crops.",
      });
    }
  };

  const addCivil = () => {
    if (coarse >= 40 && fines < 12) {
      const grading = cu !== null && cu >= 4 ? "Well-graded (good interlock when compacted)" : "Uniformly/poorly graded (higher void space, free-draining)";
      items.push({
        tag: "Civil & Construction",
        text: `Coarse-grained aggregate (${coarse.toFixed(0)}% gravel/cobble) offers strong bearing capacity and fast drainage. ${grading}.`,
      });
    } else if (fines >= 35) {
      items.push({
        tag: "Civil & Construction",
        text: "Fine-grained soil can swell, shrink, or settle unevenly under foundations; lab Atterberg limits and compaction tests are recommended.",
      });
    } else {
      items.push({
        tag: "Civil & Construction",
        text: `Sand-rich mix (${sand.toFixed(0)}% sand, ${fines.toFixed(0)}% fines) is suitable for screening bedding/fill; verify compaction and moisture before load-bearing use.`,
      });
    }
  };

  const addEnv = () => {
    if (fines >= 45) {
      items.push({
        tag: "Environmental",
        text: "Low permeability slows groundwater infiltration — useful for containment/liners, though exposed fine surfaces erode easily in heavy rain.",
      });
    } else if (fines < 10 && sand + coarse >= 85) {
      items.push({
        tag: "Environmental",
        text: "High permeability allows rapid percolation — good for soakaways and drainage, but surface spills or runoff can reach aquifers quickly.",
      });
    } else {
      items.push({
        tag: "Environmental",
        text: "Moderate permeability with mixed fractions; suitable for general vegetated drainage buffers.",
      });
    }
  };

  const addIndustrial = () => {
    if (d50 >= 0.15 && d50 <= 0.65 && fines < 5 && coarse < 5) {
      items.push({
        tag: "Glass & Manufacturing",
        text: "Clean, narrow fine-to-medium sand profile (low fines) aligns with typical silica/foundry sand size windows (verify chemistry & sieve spec).",
      });
    } else if (fines >= 50) {
      items.push({
        tag: "Ceramics & Mining",
        text: "Fine-rich distribution fits clay/slurry screening (ceramics, bricks, or fine tailings) where shrinkage and dewatering are key.",
      });
    } else {
      items.push({
        tag: "Mining & Energy",
        text: `Coarse-to-mixed fraction (d50 = ${d50.toFixed(2)} mm${cu ? `, Cu = ${cu.toFixed(1)}` : ""}) useful for quick visual checks of crushed ore, aggregate sizing, or seabed scour.`,
      });
    }
  };

  if (sector === "agriculture") {
    addAg();
    addEnv();
  } else if (sector === "civil") {
    addCivil();
    addEnv();
  } else if (sector === "environmental") {
    addEnv();
    addCivil();
  } else if (sector === "industrial") {
    addIndustrial();
    addCivil();
  } else {
    addAg();
    addCivil();
    addEnv();
    addIndustrial();
  }

  return items;
}
