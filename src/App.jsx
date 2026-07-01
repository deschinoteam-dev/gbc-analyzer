import { useState, useRef, useCallback } from "react";

const C = {
  bg: "#0A0E14", surface: "#111720", card: "#1A2332", border: "#243044",
  gold: "#D4A843", goldLight: "#F0C96B", green: "#3FB950", red: "#F85149",
  amber: "#E3B341", blue: "#58A6FF", purple: "#BC8CFF", teal: "#39D0D8",
  text: "#E6EDF3", muted: "#7D8FA3", dim: "#3D4F63",
};

const S = {
  app: { background: C.bg, minHeight: "100vh", fontFamily: "'Inter',system-ui,sans-serif", color: C.text },
  header: { background: `linear-gradient(135deg,${C.surface},${C.bg})`, borderBottom: `1px solid ${C.border}`, padding: "20px 28px", display: "flex", alignItems: "center", gap: 14 },
  logo: { width: 42, height: 42, background: `linear-gradient(135deg,${C.gold},${C.goldLight})`, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#0A0E14", fontSize: 17, flexShrink: 0 },
  main: { padding: "24px 28px", maxWidth: 1400, margin: "0 auto" },
  uploadGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 },
  uploadBox: (active, done) => ({ background: done ? C.green + "11" : active ? C.gold + "11" : C.surface, border: `2px dashed ${done ? C.green : active ? C.gold : C.border}`, borderRadius: 12, padding: 18, cursor: "pointer", transition: "all 0.2s", textAlign: "center" }),
  runBtn: { background: `linear-gradient(135deg,${C.gold},${C.goldLight})`, color: "#0A0E14", border: "none", borderRadius: 10, padding: "14px 0", fontSize: 15, fontWeight: 800, cursor: "pointer", width: "100%", marginBottom: 24, letterSpacing: -0.3 },
  downloadBtn: { background: C.green, color: "#0A0E14", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 },
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10, marginBottom: 20 },
  kpi: (a) => ({ background: C.card, border: `1px solid ${a}44`, borderRadius: 12, padding: "16px 18px" }),
  kpiNum: (a) => ({ fontSize: 30, fontWeight: 900, color: a, letterSpacing: -1.5 }),
  kpiLabel: { fontSize: 11, color: C.muted, marginTop: 3, textTransform: "uppercase", letterSpacing: 0.8 },
  tabRow: { display: "flex", gap: 4, background: C.surface, borderRadius: 10, padding: 4, marginBottom: 18 },
  tab: (a) => ({ flex: 1, padding: "9px 10px", borderRadius: 7, border: "none", background: a ? C.card : "transparent", color: a ? C.text : C.muted, fontSize: 12, fontWeight: 700, cursor: "pointer", transition: "all 0.15s" }),
  card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 18, marginBottom: 10 },
  badge: (c) => ({ background: c + "22", color: c, borderRadius: 5, padding: "2px 7px", fontSize: 11, fontWeight: 700 }),
  table: { width: "100%", borderCollapse: "collapse" },
  th: { fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.8, padding: "8px 10px", textAlign: "left", borderBottom: `1px solid ${C.border}` },
  td: { fontSize: 12, color: C.text, padding: "9px 10px", borderBottom: `1px solid ${C.border}22`, verticalAlign: "top" },
  alert: (c) => ({ background: c + "11", border: `1px solid ${c}33`, borderRadius: 10, padding: "12px 16px", marginBottom: 8, display: "flex", gap: 10, alignItems: "flex-start" }),
  sectionTitle: { fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 700, marginBottom: 10 },
  prompt: { background: "#06090E", border: `1px solid ${C.border}`, borderRadius: 7, padding: 12, fontSize: 11, fontFamily: "monospace", color: C.blue, lineHeight: 1.7, marginTop: 8 },
  copyBtn: { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 5, padding: "3px 9px", fontSize: 10, color: C.muted, cursor: "pointer", marginTop: 6 },
  buildRow: { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginBottom: 8 },
  priorityDot: (n) => ({ width: 22, height: 22, borderRadius: "50%", background: n <= 3 ? C.red : n <= 8 ? C.amber : C.green, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: "#0A0E14", flexShrink: 0 }),
};

// ── PARSERS ───────────────────────────────────────────────────
function parseCSV(text) {
  const lines = text.trim().split("\n").filter(l => l.trim());
  if (!lines.length) return [];
  const headers = lines[0].split(",").map(h => h.replace(/"/g, "").trim().toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map(line => {
    const vals = line.match(/(".*?"|[^,]+|(?<=,)(?=,)|(?<=,)$|^(?=,))/g) || line.split(",");
    const obj = {};
    headers.forEach((h, i) => { obj[h] = (vals[i] || "").replace(/"/g, "").trim(); });
    return obj;
  });
}

function parseAddress(raw) {
  if (!raw) return { street: "", unit: "", city: "", state: "FL", zip: "" };
  const unitM = raw.match(/[-#]\s*([A-Za-z0-9]+)(?=,|\s+\w+,|\s+FL)/);
  const unit = unitM ? unitM[1] : "";
  const zipM = raw.match(/\b(\d{5})\b/);
  const zip = zipM ? zipM[1] : "";
  const stateM = raw.match(/,\s*FL\b/i);
  const state = stateM ? "FL" : "";
  const cityM = raw.match(/,\s*([^,]+),\s*FL/i);
  const city = cityM ? cityM[1].trim() : "";
  let street = raw.split(",")[0].replace(/#[\w\d-]+/, "").replace(/[-]\s*[A-Za-z0-9]+$/, "").trim();
  return { street, unit, city, state, zip };
}

function parseMLSCSV(text) {
  // Detect BeachesMLS Generic Text Export by checking for key column names
  const firstLine = text.split("\n")[0] || "";
  const isBeachesMLS = firstLine.includes("List Number") || firstLine.includes("Listing Agent") || firstLine.includes("Street Number");
  
  if (isBeachesMLS) {
    // Parse BeachesMLS Generic Text Export format
    const lines = text.split("\n").filter(l => l.trim());
    if (!lines.length) return [];
    
    // Parse CSV headers - handle quoted fields
    const parseRow = (line) => {
      const result = [];
      let inQuote = false, cell = "";
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { inQuote = !inQuote; }
        else if (ch === ',' && !inQuote) { result.push(cell.trim()); cell = ""; }
        else { cell += ch; }
      }
      result.push(cell.trim());
      return result;
    };
    
    const headers = parseRow(lines[0]).map(h => h.replace(/"/g, "").trim());
    const idx = {};
    headers.forEach((h, i) => { idx[h] = i; });
    
    const get = (row, col) => {
      const i = idx[col];
      return i !== undefined ? (row[i] || "").replace(/"/g, "").trim() : "";
    };
    
    return lines.slice(1).map(line => {
      const row = parseRow(line);
      const price = parseFloat(get(row, "List Price")) || 0;
      if (!price) return null;
      
      const streetNum = get(row, "Street Number");
      const streetDir = get(row, "Street Direction Prefix");
      const streetName = get(row, "Street Name");
      const streetSuffix = get(row, "Street Suffix");
      const unit = get(row, "Unit Number");
      const city = get(row, "City");
      const state = get(row, "State Or Province") || "FL";
      const zip = get(row, "Postal Code").split(".")[0];
      
      const streetParts = [streetNum, streetDir, streetName, streetSuffix].filter(Boolean).join(" ");
      const unitStr = unit && unit !== "nan" ? ` #${unit.split(".")[0]}` : "";
      const fullAddr = `${streetParts}${unitStr}, ${city}, ${state} ${zip}`;
      
      const status = get(row, "Status"); // A=Active, P=Pending, H=Hold
      const features = get(row, "Features").toLowerCase();
      const remarks = get(row, "Public Remarks");
      const days = parseInt(get(row, "Days on Market")) || 999;
      
      // Price reduced: check if Original List Price > List Price
      const origPrice = parseFloat(get(row, "Original List Price")) || 0;
      
      return {
        price,
        status: status === "A" ? "Active" : status === "P" ? "Pending" : status === "H" ? "Hold" : "Active",
        mls_id: get(row, "List Number"),
        address: fullAddr,
        agent_name: get(row, "Listing Agent"),
        brokerage: get(row, "Agency Name"),
        beds: get(row, "Bedrooms Total"),
        baths_full: get(row, "Bathrooms Full"),
        baths_half: get(row, "Bathrooms Half"),
        sqft: get(row, "Living Area Main"),
        housing_type: get(row, "Property Sub Type"),
        available_date: get(row, "Availability Date"),
        remarks: remarks,
        unit: unitStr,
        city, state, zip,
        is_new: days <= 7,
        price_reduced: origPrice > price,
        waterfront: get(row, "Waterfront YN") === "Y",
        pool: get(row, "Pool Private YN") === "Y",
        dock: features.includes("dock") || features.includes("marina") || features.includes("boat slip"),
      };
    }).filter(l => l && l.price > 0);
  }
  
  // Fallback: generic CSV parse
  const rows = parseCSV(text);
  if (!rows.length) return parseMLSText(text);
  return rows.map(r => {
    const price = parseInt((r.list_price || r.price || r.rent || "0").replace(/[^0-9]/g, "")) || 0;
    const addr = r.address || r.street_address || r["street address"] || "";
    return {
      price,
      status: r.status || "Active",
      mls_id: r["list number"] || r["mls #"] || "",
      address: addr + (r.city ? `, ${r.city}` : "") + (r.state ? `, ${r.state}` : ""),
      agent_name: r["listing agent"] || "",
      brokerage: r["agency name"] || "",
      beds: r["bedrooms total"] || "",
      baths_full: r["bathrooms full"] || "",
      baths_half: r["bathrooms half"] || "",
      sqft: r["living area main"] || "",
      housing_type: r["property sub type"] || "",
      available_date: r["availability date"] || "",
      remarks: r["public remarks"] || "",
      is_new: false, price_reduced: false,
      waterfront: r["waterfront yn"] === "Y",
      pool: r["pool private yn"] === "Y",
      dock: false,
    };
  }).filter(l => l.price > 0);
}

function parseMLSText(text) {
  const listings = [];
  const blocks = text.split(/\n(?=\$)/).filter(b => b.trim());
  for (const block of blocks) {
    const priceM = block.match(/\$([0-9,]+)/);
    const statusM = block.match(/\b(Active Under Contract|Coming Soon|Pending|Active)\b/i);
    const mlsM = block.match(/\b([A-Z]\d{8,}|\d{8,})\b/);
    const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
    const addr = lines.find(l => l.match(/\d+\s+\w+\s+(Drive|Street|Avenue|Way|Circle|Lane|Boulevard|Road|Court|Place|Terrace|Blvd|Dr|St|Ave|Ln|Ct|Pl)/i));
    const agent = lines.find(l => l.match(/^[A-Z][a-z]+ [A-Z]/) && !l.match(/\d/) && !l.match(/FL|Street|Drive|Avenue/));
    if (priceM && (addr || agent)) {
      listings.push({
        price: parseInt(priceM[1].replace(/,/g, "")),
        status: statusM ? statusM[1] : "Active",
        mls_id: mlsM ? mlsM[1] : "",
        address: addr || "",
        agent_name: agent || "",
        beds: "", baths_full: "", baths_half: "", sqft: "", housing_type: "",
        available_date: "", remarks: block.substring(0, 400),
        is_new: /New Listing/i.test(block),
        price_reduced: /Price Reduced/i.test(block),
        waterfront: /waterfront|ocean|intracoastal|canal/i.test(block),
        pool: /pool/i.test(block),
        dock: /dock|marina|boat slip/i.test(block),
      });
    }
  }
  return listings;
}

function parseSMKeys(text) {
  const keys = [];
  const rows = parseCSV(text);
  if (rows.length) {
    rows.forEach(r => {
      const addr = r.address || r["street address"] || r.listing || "";
      if (addr) keys.push(addr.toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 22));
    });
  } else {
    text.split("\n").forEach(line => {
      const m = line.match(/(\d+\s+\S+[^,\n]*(?:Drive|Street|Avenue|Way|Circle|Lane|Boulevard|Road|Court|Place|Terrace|Blvd|Dr|St|Ave)[^,\n]*)/i);
      if (m) keys.push(m[1].toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 22));
    });
  }
  return [...new Set(keys)];
}

function addrKey(a) { return (a || "").toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 22); }
function getNiche(l) {
  const p = l.price || 0;
  if (l.dock) return { label: "Deeded Dock", color: C.teal };
  if (l.waterfront && p >= 7500) return { label: "Ultra Lux Waterfront", color: C.gold };
  if (l.waterfront) return { label: "Waterfront", color: C.blue };
  if (l.pool && p >= 5000) return { label: "Luxury Pool", color: C.purple };
  if (l.pool) return { label: "Pool Home", color: C.blue };
  if (p <= 2500) return { label: "Affordable SFH", color: C.green };
  if (p >= 8000) return { label: "Ultra Luxury", color: C.gold };
  if (p >= 4500) return { label: "Luxury", color: C.purple };
  return { label: "Core Rental", color: C.muted };
}
function boostScore(l) {
  let s = 0;
  if (l.dock) s += 30; if (l.pool) s += 25; if (l.waterfront) s += 20;
  const p = l.price || 0;
  if (p >= 1800 && p <= 3500) s += 20;
  else if (p > 3500 && p <= 7500) s += 15;
  else if (p > 7500) s += 8;
  if (l.is_new) s += 15; if (l.price_reduced) s += 10;
  return Math.min(s, 100);
}
function buildRS(l) {
  const p = Number(String(l.price || 0).replace(/,/g, ""));
  const type = l.dock ? "waterfront/dock" : l.pool ? "pool home" : l.waterfront ? "waterfront" : "residential";
  const addr = l.address ? l.address.split(",")[0] : "[address]";
  const beds = l.beds ? `${l.beds}+ bed` : "";
  const baths = l.baths_full ? `${l.baths_full}+ bath` : "";
  const size = [beds, baths].filter(Boolean).join(", ");
  const sizeStr = size ? ` ${size},` : "";
  const cityM = l.address ? l.address.match(/,\s*([^,]+),\s*FL/i) : null;
  const area = cityM ? cityM[1].trim() : "the same area";

  if (!p) {
    return `Find ACTIVE RENTAL listings similar to ${addr} — a ${type} rental in ${area}. Search comparable available rentals:${sizeStr} ${type} preferred, same area. This is for a renter who wanted this property but it just went pending — send them these as alternatives. Notify on new matches.`;
  }

  const lo = (Math.round((p * 0.85) / 100) * 100).toLocaleString();
  const hi = (Math.round((p * 1.15) / 100) * 100).toLocaleString();

  return `Find ACTIVE RENTAL listings similar to ${addr} — a ${type} rental at $${p.toLocaleString()}/mo in ${area}. Search comparable available rentals:${sizeStr} $${lo}–$${hi}/mo, ${type} preferred, same area. This is for a renter who wanted this property but it just went pending — send them these as alternatives. Notify on new matches.`;
}

function pivotScore(l) {
  let s = 50;
  if ((l.price || 0) > 3000) s += 20;
  if (l.waterfront) s += 15; if (l.pool) s += 10; if (l.dock) s += 15;
  return s;
}

// ── SHOWMOJO CSV GENERATOR ────────────────────────────────────
function buildShowMojoCSV(listings) {
  const headers = ["Code","Street Address","Unit","City","State","Zip","Housing Type","Rent","Available date","Bedrooms","Full Bathrooms","Partial Bathrooms","Offices","Square Feet","Title","Highlights","Details (new line separator)","Video URL or embed code","Images (new line separator)"];
  
  const rows = listings.map(l => {
    const parsed = parseAddress(l.address);
    const niche = getNiche(l);
    const title = [
      parsed.street || l.address.split(",")[0],
      l.pool ? "· Pool" : "",
      l.waterfront ? "· Waterfront" : "",
      l.dock ? "· Dock" : "",
    ].filter(Boolean).join(" ");
    
    const highlights = [
      l.beds ? `${l.beds} Bedrooms` : "",
      l.baths_full ? `${l.baths_full} Full Baths` : "",
      l.sqft ? `${l.sqft} sq ft` : "",
      niche.label,
      l.pool ? "Private Pool" : "",
      l.waterfront ? "Waterfront" : "",
      l.dock ? "Deeded Dock" : "",
    ].filter(Boolean).join(", ");

    const details = (l.remarks || "").replace(/"/g, "'").substring(0, 500);

    return [
      l.mls_id || "",
      parsed.street || l.address.split(",")[0] || "",
      parsed.unit || "",
      parsed.city || "",
      parsed.state || "FL",
      parsed.zip || "",
      l.housing_type || "Single Family Residence",
      l.price || "",
      l.available_date || "",
      l.beds || "",
      l.baths_full || "",
      l.baths_half || "",
      "",
      l.sqft || "",
      title,
      highlights,
      details,
      "",
      "",
    ].map(v => `"${String(v).replace(/"/g, "'")}"`).join(",");
  });

  return [headers.map(h => `"${h}"`).join(","), ...rows].join("\n");
}

function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── UPLOAD BOX ────────────────────────────────────────────────
function UploadBox({ label, hint, onFile, fileName, required, multiple }) {
  const ref = useRef();
  const [drag, setDrag] = useState(false);

  const readOne = (f) => {
    const r = new FileReader();
    r.onload = e => onFile(e.target.result, f.name);
    r.readAsText(f);
  };

  const readMerged = (fileList) => {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    Promise.all(arr.map(f => new Promise(resolve => {
      const r = new FileReader();
      r.onload = e => resolve({ name: f.name, text: String(e.target.result || "") });
      r.readAsText(f);
    }))).then(loaded => {
      let header = null;
      const dataRows = [];
      loaded.forEach(({ text }) => {
        const lines = text.split("\n").filter(l => l.trim().length > 0);
        if (!lines.length) return;
        if (header === null) header = lines[0];
        dataRows.push(...lines.slice(1));
      });
      const merged = [header, ...dataRows].filter(l => l !== undefined).join("\n");
      const combinedName = `${loaded.length} files merged: ${loaded.map(l => l.name).join(", ")}`;
      onFile(merged, combinedName);
    });
  };

  const handle = (fileList) => {
    if (!fileList || !fileList.length) return;
    if (multiple) readMerged(fileList);
    else readOne(fileList[0]);
  };

  return (
    <div style={S.uploadBox(drag, !!fileName)} onClick={() => ref.current.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}>
      <input ref={ref} type="file" accept=".csv,.txt" multiple={!!multiple} style={{ display: "none" }} onChange={e => handle(e.target.files)} />
      <div style={{ fontSize: 22, marginBottom: 6 }}>{fileName ? "✅" : required ? "📄" : "📋"}</div>
      <div style={{ fontSize: 12, fontWeight: 700, color: fileName ? C.green : C.text, marginBottom: 4 }}>{label}{multiple ? " (select all 5)" : ""}</div>
      {fileName ? <div style={{ fontSize: 10, color: C.green }}>{fileName}</div> : <div style={{ fontSize: 10, color: C.muted }}>{hint}</div>}
      {required && !fileName && <div style={{ ...S.badge(C.red), display: "inline-block", marginTop: 6 }}>Required</div>}
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export default function App() {
  const [files, setFiles] = useState({ mls: null, sm: null, perm: null, hist: null });
  const [names, setNames] = useState({});
  const [results, setResults] = useState(null);
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(null);
  const [dupWarning, setDupWarning] = useState(null);
  const [weekHistory, setWeekHistory] = useState([
    { week: "Jun 1", mls: 180, sm: 65 },
    { week: "Jun 8", mls: 195, sm: 78 },
    { week: "Jun 15", mls: 219, sm: 88 },
  ]);

  const setFile = (key) => (text, name) => {
    setFiles(f => ({ ...f, [key]: text }));
    setNames(n => ({ ...n, [key]: name }));
  };

  const run = useCallback(() => {
    if (!files.mls || !files.sm) return;
    const mlsFirstLine = files.mls.split("\n")[0] || "";
    const rawMlsListings = mlsFirstLine.includes("List Number") || mlsFirstLine.includes("Listing Agent")
      ? parseMLSCSV(files.mls)
      : files.mls.includes(",") && mlsFirstLine.toLowerCase().includes("price")
        ? parseMLSCSV(files.mls)
        : parseMLSText(files.mls);

    // De-duplicate by MLS ID (falls back to normalized address if no ID).
    // This protects against the same source file accidentally being
    // selected/merged twice, which would otherwise silently double-count
    // listings and produce duplicate rows in the ShowMojo Import CSV.
    const seenKeys = new Set();
    let dupCount = 0;
    const mlsListings = rawMlsListings.filter(l => {
      const key = (l.mls_id && l.mls_id.trim()) ? l.mls_id.trim().toUpperCase() : addrKey(l.address);
      if (!key) return true; // can't dedupe without a key, let it through
      if (seenKeys.has(key)) { dupCount++; return false; }
      seenKeys.add(key);
      return true;
    });
    setDupWarning(dupCount > 0 ? dupCount : null);

    const smKeys = parseSMKeys(files.sm);

    const active = mlsListings.filter(l => /Active|Coming Soon/i.test(l.status));
    const pending = mlsListings.filter(l => /Pending|Under Contract/i.test(l.status));
    const newL = mlsListings.filter(l => l.is_new);

    const toRemove = pending.filter(l => smKeys.some(k => addrKey(l.address).includes(k.substring(0,15)) || k.includes(addrKey(l.address).substring(0,15))));
    const toAdd = active.filter(l => !smKeys.some(k => addrKey(l.address).includes(k.substring(0,15)) || k.includes(addrKey(l.address).substring(0,15))));

    const smCount = smKeys.length;
    const mlsCount = active.length;
    const coverage = mlsCount > 0 ? Math.round((smCount / mlsCount) * 100) : 0;

    const agentMap = {};
    active.forEach(l => {
      const a = l.agent_name || "Unknown";
      if (!agentMap[a]) agentMap[a] = { name: a, active: 0, inSM: 0, missing: 0, newCount: 0 };
      agentMap[a].active++;
      const inSM = smKeys.some(k => addrKey(l.address).includes(k.substring(0,15)) || k.includes(addrKey(l.address).substring(0,15)));
      if (inSM) agentMap[a].inSM++; else agentMap[a].missing++;
      if (l.is_new) agentMap[a].newCount++;
    });

    const buildSheet = toAdd.map(l => ({ ...l, niche: getNiche(l), score: boostScore(l) }))
      .sort((a, b) => { if (a.is_new && !b.is_new) return -1; if (!a.is_new && b.is_new) return 1; return b.score - a.score; })
      .map((l, i) => ({ ...l, priority: i + 1 }));

    const boostPicks = [...toAdd].sort((a, b) => boostScore(b) - boostScore(a)).slice(0, 8);
    const totalScore = boostPicks.reduce((s, l) => s + boostScore(l), 0);
    const boostAllocated = boostPicks.map(l => ({ ...l, budget: Math.round((boostScore(l) / (totalScore || 1)) * 500), score: boostScore(l), niche: getNiche(l) })).filter(l => l.budget >= 20);

    const pivots = pending.map(l => ({ ...l, pivotScore: pivotScore(l), rsPrompt: buildRS(l), niche: getNiche(l) })).sort((a, b) => b.pivotScore - a.pivotScore);

    const today = new Date();
    const weekLabel = `${today.toLocaleString("default", { month: "short" })} ${today.getDate()}`;
    setWeekHistory(prev => {
      const newW = { week: weekLabel, mls: mlsCount, sm: smCount };
      const ex = prev.find(w => w.week === weekLabel);
      return ex ? prev.map(w => w.week === weekLabel ? newW : w) : [...prev, newW].slice(-8);
    });

    setResults({ toRemove, toAdd, newListings: newL, pivots, boostAllocated, agentRankings: Object.values(agentMap).sort((a, b) => b.missing - a.missing), buildSheet, coverage, gap: mlsCount - smCount, smCount, mlsCount });
    setTab(0);
  }, [files]);

  const copy = (text, id) => { navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(null), 2000); };
  const tabs = ["📋 Action Report", "🏗️ Build Sheet", "🏆 Agents", "💰 Boost", "🔄 Pivots", "📈 Trends"];

  return (
    <div style={S.app}>
      <div style={S.header}>
        <div style={S.logo}>GB</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: -0.5 }}>GBC Permission Intelligence Analyzer</div>
          <div style={{ fontSize: 12, color: C.muted }}>Upload CSVs → Run → Download ShowMojo Import</div>
        </div>
        {results && (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: results.coverage >= 80 ? C.green : results.coverage >= 50 ? C.amber : C.red, letterSpacing: -1 }}>{results.coverage}%</div>
            <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.8 }}>Coverage</div>
          </div>
        )}
      </div>

      <div style={S.main}>
        {dupWarning && (
          <div style={{ ...S.alert(C.amber), marginBottom: 16 }}>
            <span>⚠️</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{dupWarning} duplicate listing{dupWarning === 1 ? "" : "s"} removed automatically</div>
              <div style={{ fontSize: 11, color: C.muted }}>This usually means the same MLS export file was selected more than once, or one of your 5 groups is missing and another got picked twice by mistake. Double-check the MLS Export file list above shows 5 distinct groups (1–5), not a repeat.</div>
            </div>
          </div>
        )}
        <div style={S.uploadGrid}>
          <UploadBox label="MLS Export" hint="BeachesMLS saved search CSV export — select all 5 textexport files at once" onFile={setFile("mls")} fileName={names.mls} required multiple />
          <UploadBox label="ShowMojo Export" hint="Reports → Export CSV from ShowMojo" onFile={setFile("sm")} fileName={names.sm} required />
          <UploadBox label="Notion Permission List" hint="Exported from Notion board (optional)" onFile={setFile("perm")} fileName={names.perm} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
          <UploadBox label="ShowMojo Listing History" hint="Performance CSV — Reports → Export (optional)" onFile={setFile("hist")} fileName={names.hist} />
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 18, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 22 }}>📥</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>ShowMojo Import Template</div>
            <div style={{ fontSize: 10, color: C.muted, textAlign: "center" }}>Download after running analysis</div>
            {results && results.buildSheet.length > 0 && (
              <button style={S.downloadBtn} onClick={() => downloadCSV(buildShowMojoCSV(results.buildSheet), `GBC_ShowMojo_Import_${new Date().toISOString().slice(0,10)}.csv`)}>
                ⬇ Download {results.buildSheet.length} Listings
              </button>
            )}
          </div>
        </div>

        <button style={{ ...S.runBtn, opacity: (!files.mls || !files.sm) ? 0.5 : 1 }} onClick={run} disabled={!files.mls || !files.sm}>
          {(!files.mls || !files.sm) ? "Upload MLS + ShowMojo exports to run" : "⚡ Run Weekly Analysis"}
        </button>

        {results && (
          <>
            <div style={S.kpiGrid}>
              {[["MLS Active", results.mlsCount, C.blue],["ShowMojo Live", results.smCount, C.teal],["Gap to 100%", results.gap, C.red],["Remove Now", results.toRemove.length, C.amber],["New This Week", results.newListings.length, C.green]].map(([label, val, color], i) => (
                <div key={i} style={S.kpi(color)}>
                  <div style={S.kpiNum(color)}>{val}</div>
                  <div style={S.kpiLabel}>{label}</div>
                </div>
              ))}
            </div>

            <div style={{ ...S.card, marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>Coverage → 100% Goal</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 13, color: results.coverage >= 80 ? C.green : C.amber, fontWeight: 700 }}>{results.coverage}% ({results.smCount} of {results.mlsCount})</span>
                  <button style={S.downloadBtn} onClick={() => downloadCSV(buildShowMojoCSV(results.buildSheet), `GBC_ShowMojo_Import_${new Date().toISOString().slice(0,10)}.csv`)}>
                    ⬇ Download ShowMojo Import CSV
                  </button>
                </div>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: C.border, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(results.coverage, 100)}%`, background: results.coverage >= 80 ? C.green : results.coverage >= 50 ? C.amber : C.red, borderRadius: 4, transition: "width 0.5s" }} />
              </div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>Add {results.toAdd.length} listings · Remove {results.toRemove.length} pending · Download CSV → upload to ShowMojo Settings → Listing Import</div>
            </div>

            <div style={S.tabRow}>
              {tabs.map((t, i) => <button key={i} style={S.tab(tab === i)} onClick={() => setTab(i)}>{t}</button>)}
            </div>

            {tab === 0 && (
              <div>
                {results.toRemove.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={S.sectionTitle}>🚨 Remove from ShowMojo NOW — 72hr Clock</div>
                    {results.toRemove.map((l, i) => (
                      <div key={i} style={S.alert(C.red)}>
                        <span>🔴</span>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>${(l.price||0).toLocaleString()}/mo · {l.address}</div>
                          <div style={{ fontSize: 11, color: C.muted }}>Pending/Under Contract · Remove within 72 hours · Agent: {l.agent_name}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {results.newListings.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={S.sectionTitle}>🔥 New This Week — First Mover</div>
                    {results.newListings.map((l, i) => (
                      <div key={i} style={S.alert(C.green)}>
                        <span>🟢</span>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>${(l.price||0).toLocaleString()}/mo · {l.address}</div>
                          <div style={{ fontSize: 11, color: C.muted }}>Agent: {l.agent_name} · <span style={{ color: C.gold }}>FUB: Tag GBC Permission Request</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={S.sectionTitle}>✅ Add to ShowMojo ({results.toAdd.length} listings)</div>
                  <button style={S.downloadBtn} onClick={() => downloadCSV(buildShowMojoCSV(results.buildSheet), `GBC_ShowMojo_Import_${new Date().toISOString().slice(0,10)}.csv`)}>
                    ⬇ Download ShowMojo Import CSV
                  </button>
                </div>
                <table style={S.table}>
                  <thead><tr>
                    <th style={S.th}>#</th><th style={S.th}>Price</th><th style={S.th}>Address</th><th style={S.th}>Agent</th><th style={S.th}>Niche</th><th style={S.th}>Flags</th>
                  </tr></thead>
                  <tbody>
                    {results.buildSheet.map((l, i) => {
                      const n = l.niche || getNiche(l);
                      return (
                        <tr key={i}>
                          <td style={S.td}><div style={S.priorityDot(l.priority)}>{l.priority}</div></td>
                          <td style={S.td}><strong>${(l.price||0).toLocaleString()}</strong></td>
                          <td style={S.td}>{l.address||"—"}</td>
                          <td style={S.td}>{l.agent_name||"—"}</td>
                          <td style={S.td}><span style={S.badge(n.color)}>{n.label}</span></td>
                          <td style={S.td}>
                            {l.is_new && <span style={{ ...S.badge(C.green), marginRight: 4 }}>NEW</span>}
                            {l.price_reduced && <span style={S.badge(C.amber)}>↓</span>}
                            {l.pool && <span style={{ ...S.badge(C.blue), marginRight: 4 }}>Pool</span>}
                            {l.waterfront && <span style={S.badge(C.teal)}>Water</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 1 && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={S.sectionTitle}>🏗️ Nubia's Build Sheet — {results.buildSheet.length} listings</div>
                  <button style={S.downloadBtn} onClick={() => downloadCSV(buildShowMojoCSV(results.buildSheet), `GBC_ShowMojo_Import_${new Date().toISOString().slice(0,10)}.csv`)}>
                    ⬇ Download ShowMojo Import CSV ({results.buildSheet.length} listings)
                  </button>
                </div>
                <div style={{ ...S.card, background: "#0A3020", borderColor: C.green + "44", marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: C.green, fontWeight: 700, marginBottom: 4 }}>How to use this CSV:</div>
                  <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.8 }}>
                    1. Click Download above → file saves to Downloads<br />
                    2. Go to ShowMojo → Settings → Listings → Listing Import<br />
                    3. Click "Choose File" → select the downloaded CSV → click Upload<br />
                    4. ShowMojo imports all listings automatically<br />
                    5. Nubia then opens each listing to add photos and set photo order
                  </div>
                </div>
                {results.buildSheet.map((l, i) => {
                  const n = l.niche || getNiche(l);
                  const parsed = parseAddress(l.address);
                  return (
                    <div key={i} style={S.buildRow}>
                      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                        <div style={S.priorityDot(l.priority)}>{l.priority}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 700 }}>${(l.price||0).toLocaleString()}/mo · {l.address}</div>
                              <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                                Agent: <strong style={{ color: C.text }}>{l.agent_name||"—"}</strong>
                                {l.mls_id ? ` · MLS# ${l.mls_id}` : ""}
                                {l.beds ? ` · ${l.beds}bd` : ""}
                                {l.baths_full ? `/${l.baths_full}ba` : ""}
                                {l.sqft ? ` · ${l.sqft} sqft` : ""}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <span style={S.badge(n.color)}>{n.label}</span>
                              {l.is_new && <span style={S.badge(C.green)}>NEW</span>}
                              {l.pool && <span style={S.badge(C.blue)}>🏊 Pool</span>}
                              {l.waterfront && <span style={S.badge(C.teal)}>🌊 Water</span>}
                              {l.dock && <span style={S.badge(C.teal)}>⚓ Dock</span>}
                            </div>
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
                            <div style={{ background: C.card, borderRadius: 6, padding: "8px 10px" }}>
                              <div style={{ fontSize: 10, color: C.muted, marginBottom: 2 }}>SHOWMOJO TITLE</div>
                              <div style={{ fontSize: 11 }}>{l.address ? l.address.split(",")[0] : "—"}{l.pool ? " · Pool" : ""}{l.waterfront ? " · Waterfront" : ""}</div>
                            </div>
                            <div style={{ background: C.card, borderRadius: 6, padding: "8px 10px" }}>
                              <div style={{ fontSize: 10, color: C.muted, marginBottom: 2 }}>RENT</div>
                              <div style={{ fontSize: 13, color: C.gold, fontWeight: 800 }}>${(l.price||0).toLocaleString()}/mo</div>
                            </div>
                            <div style={{ background: C.card, borderRadius: 6, padding: "8px 10px" }}>
                              <div style={{ fontSize: 10, color: C.muted, marginBottom: 2 }}>BOOST SCORE</div>
                              <div style={{ fontSize: 11, color: l.score > 60 ? C.green : C.muted }}>{l.score}/100</div>
                            </div>
                          </div>
                          {l.remarks && (
                            <div style={{ background: C.card, borderRadius: 6, padding: "8px 10px", marginBottom: 6 }}>
                              <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>DESCRIPTION (from MLS — edit before publishing)</div>
                              <div style={{ fontSize: 11, lineHeight: 1.6 }}>{l.remarks.substring(0, 250)}</div>
                            </div>
                          )}
                          <div style={{ fontSize: 10, color: C.dim }}>
                            ☐ Imported via CSV &nbsp;·&nbsp; ☐ Photos uploaded &nbsp;·&nbsp; ☐ Lead photo set &nbsp;·&nbsp; ☐ Published
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 2 && (
              <div>
                <div style={S.sectionTitle}>🏆 Agent Coverage Rankings</div>
                <table style={S.table}>
                  <thead><tr><th style={S.th}>#</th><th style={S.th}>Agent</th><th style={S.th}>MLS Active</th><th style={S.th}>In ShowMojo</th><th style={S.th}>Missing</th><th style={S.th}>New</th><th style={S.th}>Coverage</th></tr></thead>
                  <tbody>
                    {results.agentRankings.map((a, i) => {
                      const cov = a.active > 0 ? Math.round((a.inSM / a.active) * 100) : 0;
                      return (
                        <tr key={i} style={{ background: a.missing > 3 ? C.red + "08" : "transparent" }}>
                          <td style={S.td}>{i+1}</td>
                          <td style={S.td}><strong>{a.name}</strong></td>
                          <td style={{ ...S.td, color: C.blue }}>{a.active}</td>
                          <td style={{ ...S.td, color: C.green }}>{a.inSM}</td>
                          <td style={{ ...S.td, color: a.missing > 0 ? C.red : C.muted, fontWeight: a.missing > 0 ? 700 : 400 }}>{a.missing}</td>
                          <td style={{ ...S.td, color: C.amber }}>{a.newCount > 0 ? a.newCount : "—"}</td>
                          <td style={S.td}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, height: 5, borderRadius: 3, background: C.border, overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${cov}%`, background: cov === 100 ? C.green : cov > 50 ? C.amber : C.red, borderRadius: 3 }} />
                              </div>
                              <span style={{ fontSize: 11, color: cov === 100 ? C.green : C.muted, width: 32, textAlign: "right" }}>{cov}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 3 && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={S.sectionTitle}>💰 Weekly Boost Recipe — $500 FB Marketplace</div>
                  <span style={S.badge(C.gold)}>${results.boostAllocated.reduce((s,l) => s+l.budget, 0)} allocated</span>
                </div>
                <div style={{ ...S.card, background: "#0A1A2A", borderColor: C.blue + "44", marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: C.blue, fontWeight: 700, marginBottom: 6 }}>How to execute each boost:</div>
                  <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.9 }}>
                    <strong style={{ color: C.text }}>Option A — FB Marketplace Boost (easiest):</strong> Open the listing on Facebook Marketplace → click "Boost listing" → set budget and duration → target zip codes below → publish<br />
                    <strong style={{ color: C.text }}>Option B — FB Ads Manager:</strong> Create new ad → Traffic/Lead objective → paste the ad copy below → upload ShowMojo listing photo → set audience to target zips → set daily budget<br />
                    <strong style={{ color: C.text }}>Timing:</strong> Run boosts Tuesday–Thursday for highest renter engagement. Refresh weekly.
                  </div>
                </div>
                {results.boostAllocated.map((l, i) => {
                  const addr = l.address || "";
                  const city = addr.split(",")[1]?.trim() || "the area";
                  const zip = addr.match(/\b\d{5}\b/)?.[0] || "";
                  const features = [l.pool ? "private pool" : null, l.waterfront ? "waterfront views" : null, l.dock ? "deeded dock" : null].filter(Boolean);
                  const featureStr = features.length ? ` with ${features.join(" and ")}` : "";
                  const beds = l.beds ? `${l.beds}BR` : "";
                  const baths = l.baths_full ? `${l.baths_full}BA` : "";
                  const size = [beds, baths].filter(Boolean).join("/");

                  const adTitle = `${size ? size + " · " : ""}${l.niche?.label || "Rental"}${featureStr} — $${(l.price||0).toLocaleString()}/mo · ${city}`;

                  const adBody = `🏠 ${addr.split(",")[0]}${featureStr ? " — " + features.map(f => f.charAt(0).toUpperCase() + f.slice(1)).join(" + ") : ""}
💰 $${(l.price||0).toLocaleString()}/mo${l.available_date ? ` · Available ${l.available_date}` : " · Available Now"}
${size ? `🛏 ${size}` : ""}${l.sqft ? ` · ${Number(l.sqft).toLocaleString()} sq ft` : ""}

✅ Screened tenants welcome
✅ Schedule a showing 24/7 online
✅ Fast application process

📍 ${city}${zip ? `, FL ${zip}` : ", FL"}

Schedule your showing at showmojo.com/l/GoldenBridgePM
Questions? Call or text: 772-303-1015`;

                  const targetZips = zip ? [zip, "nearby zip codes"] : ["Treasure Coast", "Palm Beach County"];
                  const duration = Math.round(l.budget / 10); // ~$10/day

                  return (
                    <div key={i} style={S.card}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>${(l.price||0).toLocaleString()}/mo · {addr}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
                            <span style={S.badge(l.niche.color)}>{l.niche.label}</span>
                            <span style={{ marginLeft: 8, color: C.muted }}>Boost score: {l.score}/100</span>
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 24, fontWeight: 900, color: C.gold }}>${l.budget}</div>
                          <div style={{ fontSize: 10, color: C.muted }}>{duration} days @ ~$10/day</div>
                        </div>
                      </div>

                      <div style={{ height: 5, borderRadius: 3, background: C.border, overflow: "hidden", marginBottom: 14 }}>
                        <div style={{ height: "100%", width: `${l.score}%`, background: l.niche.color, borderRadius: 3 }} />
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                        <div style={{ background: C.surface, borderRadius: 8, padding: "10px 12px" }}>
                          <div style={{ fontSize: 10, color: C.muted, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.8 }}>FB Marketplace Ad Title</div>
                          <div style={{ fontSize: 12, color: C.text, lineHeight: 1.5 }}>{adTitle}</div>
                          <button style={{ ...S.copyBtn, marginTop: 8 }} onClick={() => copy(adTitle, `title-${i}`)}>{copied === `title-${i}` ? "✓ Copied" : "Copy title"}</button>
                        </div>
                        <div style={{ background: C.surface, borderRadius: 8, padding: "10px 12px" }}>
                          <div style={{ fontSize: 10, color: C.muted, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.8 }}>Target Audience</div>
                          <div style={{ fontSize: 11, color: C.text, lineHeight: 1.7 }}>
                            📍 {city}{zip ? ` (${zip})` : ""}<br />
                            👥 Ages 25–55 · Renters · Local area<br />
                            💵 Income: ${Math.round((l.price||0) * 3).toLocaleString()}+/yr<br />
                            📅 Duration: {duration} days
                          </div>
                        </div>
                      </div>

                      <div style={{ background: C.surface, borderRadius: 8, padding: "10px 12px", marginBottom: 10 }}>
                        <div style={{ fontSize: 10, color: C.muted, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.8 }}>Ad Body Copy — paste into FB Marketplace or Ads Manager</div>
                        <div style={{ fontSize: 11, color: C.text, fontFamily: "monospace", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{adBody}</div>
                        <button style={{ ...S.copyBtn, marginTop: 8 }} onClick={() => copy(adBody, `body-${i}`)}>{copied === `body-${i}` ? "✓ Copied" : "Copy ad copy"}</button>
                      </div>

                      <div style={{ fontSize: 10, color: C.dim }}>
                        ☐ FB Marketplace post created &nbsp;·&nbsp; ☐ Boost activated &nbsp;·&nbsp; ☐ Budget set: ${l.budget} &nbsp;·&nbsp; ☐ ShowMojo link confirmed
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 4 && (
              <div>
                <div style={S.sectionTitle}>🔄 Pivot Window — PM Conversion + RealScout</div>
                {results.pivots.length === 0
                  ? <div style={{ color: C.muted, textAlign: "center", padding: 24 }}>No pending listings this week</div>
                  : results.pivots.map((l, i) => (
                    <div key={i} style={S.card}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>${(l.price||0).toLocaleString()}/mo · {l.address}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}><span style={S.badge(l.niche.color)}>{l.niche.label}</span><span style={{ ...S.badge(C.amber), marginLeft: 6 }}>PENDING</span></div>
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: C.purple }}>P{l.pivotScore}</div>
                      </div>
                      <div style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>
                        <strong style={{ color: C.text }}>① FUB:</strong> Tag <span style={{ color: C.gold }}>PM-Pivot-Window</span> → Jay call tomorrow &nbsp;·&nbsp;
                        <strong style={{ color: C.text }}>② ShowMojo:</strong> Remove 72hr &nbsp;·&nbsp;
                        <strong style={{ color: C.text }}>③ RealScout:</strong> Review prompt → approve → launch
                      </div>
                      <div style={S.prompt}>{l.rsPrompt}</div>
                      <button style={S.copyBtn} onClick={() => copy(l.rsPrompt, i)}>{copied === i ? "✓ Copied" : "Copy prompt"}</button>
                    </div>
                  ))
                }
              </div>
            )}

            {tab === 5 && (
              <div>
                <div style={S.sectionTitle}>📈 Weekly Inventory Trends</div>
                <table style={S.table}>
                  <thead><tr><th style={S.th}>Week</th><th style={S.th}>MLS Inventory</th><th style={S.th}>ShowMojo</th><th style={S.th}>Gap</th><th style={S.th}>Coverage %</th></tr></thead>
                  <tbody>
                    {weekHistory.map((w, i) => {
                      const cov = Math.round((w.sm / w.mls) * 100);
                      return (
                        <tr key={i} style={{ background: i === weekHistory.length - 1 ? C.gold + "08" : "transparent" }}>
                          <td style={S.td}><strong>{w.week}</strong>{i === weekHistory.length - 1 ? " ← this week" : ""}</td>
                          <td style={{ ...S.td, color: C.blue }}>{w.mls}</td>
                          <td style={{ ...S.td, color: C.green }}>{w.sm}</td>
                          <td style={{ ...S.td, color: C.red }}>{w.mls - w.sm}</td>
                          <td style={S.td}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, height: 5, borderRadius: 3, background: C.border, overflow: "hidden", minWidth: 80 }}>
                                <div style={{ height: "100%", width: `${cov}%`, background: cov >= 80 ? C.green : cov >= 50 ? C.amber : C.red, borderRadius: 3 }} />
                              </div>
                              <span style={{ fontSize: 12, fontWeight: 700, color: cov >= 80 ? C.green : C.amber }}>{cov}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div style={{ ...S.card, marginTop: 16, background: C.surface }}>
                  <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.8 }}>
                    <strong style={{ color: C.text }}>Target:</strong> 100% coverage — every permissioned active listing in ShowMojo<br />
                    <strong style={{ color: C.text }}>KPI:</strong> ShowMojo Active ÷ Permissioned MLS Active = Coverage %<br />
                    <strong style={{ color: C.text }}>Trajectory:</strong> {weekHistory.length >= 2 ? `+${weekHistory[weekHistory.length-1].sm - weekHistory[weekHistory.length-2].sm} ShowMojo listings added last week` : "Tracking begins this week"}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
