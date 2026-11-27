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
  const plotX = 120;
  const plotY = 70;
  const scale = Math.min(650 / plotWidth, 450 / plotDepth);
  const plotW = plotWidth * scale;
  const plotH = plotDepth * scale;
  const houseW = houseWidth * scale;
  const houseH = houseDepth * scale;
  const houseX = plotX + (plotW - houseW) / 2;
  const houseY = plotY + (plotH - houseH) / 2;
  const columns = Math.ceil(Math.sqrt(roomNames.length));
  const rows = Math.ceil(roomNames.length / columns);
  let roomShapes = "";

  roomNames.forEach((room, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const cellW = houseW / columns;
    const cellH = houseH / rows;
    const x = houseX + col * cellW;
    const y = houseY + row * cellH;
    const label = escapeXml(room);
    roomShapes += `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="#f9fbf6" stroke="#4f7968" stroke-width="2"/>`;
    roomShapes += `<text x="${x + cellW / 2}" y="${y + cellH / 2}" text-anchor="middle" dominant-baseline="middle" class="room-label">${label}</text>`;
  });

  svg.innerHTML = `
    <style>
      .dim{font:13px 'DM Mono',monospace;fill:#536b5e}.tag{font:11px 'DM Mono',monospace;fill:#77857a;letter-spacing:1px}.room-label{font:600 12px 'DM Sans',sans-serif;fill:#234a3c}
    </style>
    <rect width="900" height="600" fill="#f0f2ea"/>
    <text x="${plotX + plotW / 2}" y="${plotY - 20}" text-anchor="middle" class="dim">PLOT WIDTH · ${fmt(plotWidth, 1)} m</text>
    <text x="${plotX - 17}" y="${plotY + plotH / 2}" text-anchor="middle" class="dim" transform="rotate(-90 ${plotX - 17} ${plotY + plotH / 2})">PLOT DEPTH · ${fmt(plotDepth, 1)} m</text>
    <rect x="${plotX}" y="${plotY}" width="${plotW}" height="${plotH}" fill="#e7ede2" stroke="#bd8a54" stroke-width="3" stroke-dasharray="9 7"/>
    ${roomShapes}
    <text x="${houseX + houseW / 2}" y="${Math.min(plotY + plotH + 35, 565)}" text-anchor="middle" class="tag">HOUSE FOOTPRINT · ${fmt(houseWidth, 1)} × ${fmt(houseDepth, 1)} m</text>
    <text x="${plotX + 10}" y="${plotY + 21}" class="tag">PLOT BOUNDARY</text>
  `;
  byId("plan-caption").textContent = `${roomNames.length} rooms · centred concept footprint · one floor shown`;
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
