const byId = (id) => document.getElementById(id);
const form = byId("planner-form");
const svg = byId("plan-svg");
const photoInput = byId("site-photo");
let photoUrl = null;
let requestVersion = 0;
let debounceTimer = null;

const materials = [
  { name: "Cement", factor: "cement-factor", rate: "cement-rate" },
  { name: "Steel", factor: "steel-factor", rate: "steel-rate" },
  { name: "Bricks", factor: "brick-factor", rate: "brick-rate" },
  { name: "Sand", factor: "sand-factor", rate: "sand-rate" },
  { name: "Aggregate", factor: "aggregate-factor", rate: "aggregate-rate" },
];

function value(id) {
  return Number(byId(id).value);
}

function fmt(number, digits = 0) {
  return Number(number).toLocaleString("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

function money(number) {
  return `₹${fmt(number)}`;
}

function escapeXml(text) {
  return String(text).replace(/[<>&"']/g, (char) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
  })[char]);
}

function drawPlan(plotWidth, plotDepth, houseWidth, houseDepth, roomNames) {
  const plotScale = Math.min(220 / plotWidth, 290 / plotDepth);
  const plotW = plotWidth * plotScale;
  const plotH = plotDepth * plotScale;
  const plotX = 25 + (235 - plotW) / 2;
  const plotY = 205 + (300 - plotH) / 2;
  const houseW = houseWidth * plotScale;
  const houseH = houseDepth * plotScale;
  const houseX = plotX + (plotW - houseW) / 2;
  const houseY = plotY + (plotH - houseH) / 2;
  const columns = 2;
  const rows = Math.ceil(roomNames.length / columns);
  const roomTiles = roomNames.map((room, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = 300 + col * 292;
    const y = 145 + row * 190;
    const key = room.toLowerCase();
    let furniture;
    if (/bed|master|guest/.test(key)) furniture = ["Bed", "Wardrobe", "Dressing table", "Bedside" ];
    else if (/living|lounge|family|drawing/.test(key)) furniture = ["Sofa", "Coffee table", "TV unit"];
    else if (/kitchen/.test(key)) furniture = ["Counter", "Sink", "Stove", "Fridge"];
    else if (/bath|toilet|wash/.test(key)) furniture = ["Shower", "Washbasin", "WC"];
    else if (/dining/.test(key)) furniture = ["Dining table", "Chairs", "Storage"];
    else if (/study|office/.test(key)) furniture = ["Desk", "Chair", "Bookcase"];
    else furniture = ["Storage", "Table", "Seating"];
    const cx = x + 132;
    const cy = y + 83;
    const floor = `<path d="M${cx - 92} ${cy} L${cx} ${cy - 42} L${cx + 92} ${cy} L${cx} ${cy + 42} Z" fill="#e5eee5" stroke="#557a68" stroke-width="1.5"/>`;
    const walls = `<path d="M${cx - 92} ${cy} L${cx} ${cy - 42} L${cx} ${cy - 76} L${cx - 92} ${cy - 34} Z" fill="#d4e3d8" stroke="#557a68"/><path d="M${cx} ${cy - 42} L${cx + 92} ${cy} L${cx + 92} ${cy - 34} L${cx} ${cy - 76} Z" fill="#c4d8ca" stroke="#557a68"/>`;
    const colors = ["#729a86", "#c39b6d", "#7895a2", "#baa783"];
    const furnitureBlocks = furniture.slice(0, 4).map((item, itemIndex) => {
      const positions = [[cx - 42, cy - 2], [cx + 22, cy - 17], [cx - 4, cy + 16], [cx + 45, cy + 6]];
      const [fx, fy] = positions[itemIndex];
      const w = itemIndex === 0 ? 27 : 19;
      const d = itemIndex === 0 ? 17 : 13;
      const h = itemIndex === 0 ? 19 : 15;
      const color = colors[itemIndex];
      return `<path d="M${fx - w / 2} ${fy} L${fx} ${fy - d / 2} L${fx + w / 2} ${fy} L${fx} ${fy + d / 2} Z" fill="${color}" stroke="#385d4d" stroke-width="1"/><path d="M${fx - w / 2} ${fy} L${fx} ${fy + d / 2} L${fx} ${fy + d / 2 + h} L${fx - w / 2} ${fy + h} Z" fill="#557b68" stroke="#385d4d" stroke-width="1"/><path d="M${fx} ${fy + d / 2} L${fx + w / 2} ${fy} L${fx + w / 2} ${fy + h} L${fx} ${fy + d / 2 + h} Z" fill="#416854" stroke="#385d4d" stroke-width="1"/>`;
    }).join("");
    const shortFurniture = furniture.join(" · ");
    return `<g><rect x="${x}" y="${y}" width="278" height="178" rx="9" fill="#fffefa" stroke="#dfe5dd"/><text x="${x + 15}" y="${y + 20}" class="room-title">${escapeXml(room)}</text>${walls}${floor}${furnitureBlocks}<text x="${x + 14}" y="${y + 159}" class="furniture-note">${escapeXml(shortFurniture)}</text></g>`;
  }).join("");

  const canvasHeight = Math.max(700, 170 + rows * 190);
  svg.setAttribute("viewBox", `0 0 900 ${canvasHeight}`);
  svg.style.maxHeight = "none";
  svg.innerHTML = `
    <style>
      .dim{font:16px 'DM Mono',monospace;fill:#536b5e}.tag{font:13px 'DM Mono',monospace;fill:#77857a;letter-spacing:1px}.panel-title{font:700 20px 'DM Sans',sans-serif;fill:#234a3c}.panel-note{font:14px 'DM Sans',sans-serif;fill:#77857a}.room-title{font:700 18px 'DM Sans',sans-serif;fill:#234a3c}.furniture-note{font:13px 'DM Sans',sans-serif;fill:#63756a}
    </style>
    <rect width="900" height="${canvasHeight}" fill="#f0f2ea"/>
    <text x="25" y="42" class="panel-title">PLOT OVERVIEW</text>
    <text x="25" y="62" class="panel-note">Scale view</text>
    <text x="300" y="42" class="panel-title">3D ROOM CONCEPT</text>
    <text x="300" y="62" class="panel-note">Room-specific furniture shown in position · concept view</text>
    <line x1="275" y1="30" x2="275" y2="${Math.max(660, 150 + rows * 190)}" stroke="#d8ded3"/>
    <text x="${plotX + plotW / 2}" y="${plotY - 12}" text-anchor="middle" class="dim">${fmt(plotWidth, 1)} m</text>
    <text x="${plotX - 10}" y="${plotY + plotH / 2}" text-anchor="middle" class="dim" transform="rotate(-90 ${plotX - 10} ${plotY + plotH / 2})">${fmt(plotDepth, 1)} m</text>
    <rect x="${plotX}" y="${plotY}" width="${plotW}" height="${plotH}" fill="#e7ede2" stroke="#bd8a54" stroke-width="2.5" stroke-dasharray="8 6"/>
    <rect x="${houseX}" y="${houseY}" width="${houseW}" height="${houseH}" fill="#dceee6" stroke="#4f7968" stroke-width="2"/>
    <text x="${plotX + plotW / 2}" y="${Math.min(plotY + plotH + 20, 555)}" text-anchor="middle" class="tag">${fmt(plotWidth * plotDepth, 1)} m² LAND</text>
    ${roomTiles}
  `;
  byId("plan-caption").textContent = `${roomNames.length} furnished room concepts · isometric 3D-style view · one floor shown`;
}

async function updateResults() {
  const version = ++requestVersion;
  const error = byId("form-error");
  error.textContent = "";

  const plotWidth = value("plot-width");
  const plotDepth = value("plot-depth");
  const houseWidth = value("house-width");
  const houseDepth = value("house-depth");
  const floors = value("floors");
  const rooms = byId("rooms").value.split(",").map((name) => name.trim()).filter(Boolean).slice(0, 12);

  if ([plotWidth, plotDepth, houseWidth, houseDepth, floors].some((n) => !Number.isFinite(n) || n <= 0)) {
    error.textContent = "Enter positive dimensions and a floor count.";
    return;
  }
  if (houseWidth > plotWidth || houseDepth > plotDepth) {
    error.textContent = "The house footprint must fit within the entered plot dimensions.";
    return;
  }
  if (rooms.length === 0) {
    error.textContent = "Enter at least one room name, separated by commas.";
    return;
  }

  const payload = {
    plot_width: plotWidth,
    plot_depth: plotDepth,
    house_width: houseWidth,
    house_depth: houseDepth,
    floors,
    construction_rate: value("build-rate") || 0,
  };
  materials.forEach((item) => {
    payload[item.factor.replaceAll("-", "_")] = value(item.factor) || 0;
    payload[item.rate.replaceAll("-", "_")] = value(item.rate) || 0;
  });

  try {
    const response = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (version !== requestVersion) return;
    if (!response.ok) throw new Error(data.error || "Could not calculate this estimate.");

    drawPlan(plotWidth, plotDepth, houseWidth, houseDepth, rooms);
    window.dispatchEvent(new CustomEvent("bhoomi:plan", {
      detail: { plotWidth, plotDepth, houseWidth, houseDepth, floors, rooms },
    }));
    byId("land-area").textContent = `${fmt(data.land_area_sqm, 1)} m²`;
    byId("land-area-sub").textContent = `${fmt(data.land_area_sqft)} sq ft`;
    byId("built-area").textContent = `${fmt(data.built_area_sqft)} sq ft`;
    byId("built-area-sub").textContent = `${fmt(data.floor_area_sqm, 1)} m² per floor · ${data.floors} floor(s)`;
    byId("cost-range").textContent = data.construction_rate > 0
      ? `${money(data.cost_low)}–${money(data.cost_high)}`
      : "Enter a rate";
    byId("cost-caption").textContent = data.construction_rate > 0
      ? `At ${money(data.construction_rate)} per sq ft · ±15% planning range`
      : "Add a local all-in rate above";

    byId("materials-list").innerHTML = data.materials.map((item) =>
      `<div class="material-row"><span>${item.name}</span><strong>${fmt(item.quantity)} ${item.unit}</strong><small>${money(item.cost)} at entered rate</small></div>`
    ).join("");
  } catch (err) {
    if (version !== requestVersion) return;
    error.textContent = err.message.includes("Failed to fetch")
      ? "The Python app is not connected. Start it with: python app.py"
      : err.message;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  updateResults().then(() => byId("results-panel").scrollIntoView({ behavior: "smooth", block: "start" }));
});

photoInput.addEventListener("change", () => {
  const file = photoInput.files && photoInput.files[0];
  if (!file) return;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = URL.createObjectURL(file);
  byId("photo-preview").src = photoUrl;
  byId("result-photo").src = photoUrl;
  byId("photo-preview-wrap").hidden = false;
  byId("site-photo-result").hidden = false;
});

byId("remove-photo").addEventListener("click", () => {
  photoInput.value = "";
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = null;
  byId("photo-preview-wrap").hidden = true;
  byId("site-photo-result").hidden = true;
});

byId("download-plan").addEventListener("click", () => {
  const source = new XMLSerializer().serializeToString(svg);
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "bhoomi-blueprint-concept.svg";
  link.click();
  URL.revokeObjectURL(link.href);
});

document.querySelectorAll("#planner-form input").forEach((input) => {
  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(updateResults, 250);
  });
});

byId("year").textContent = new Date().getFullYear();
updateResults();
