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

function drawPlan(plotWidth, plotDepth, houseWidth, houseDepth) {
  const plotScale = Math.min(340 / plotWidth, 340 / plotDepth);
  const plotW = plotWidth * plotScale;
  const plotH = plotDepth * plotScale;
  const plotX = (520 - plotW) / 2;
  const plotY = 275 - plotH / 2;
  const houseW = houseWidth * plotScale;
  const houseH = houseDepth * plotScale;
  const houseX = plotX + (plotW - houseW) / 2;
  const houseY = plotY + (plotH - houseH) / 2;
  svg.setAttribute("viewBox", "0 0 520 550");
  svg.style.maxHeight = "none";
  svg.innerHTML = `
    <style>
      .dim{font:17px 'DM Mono',monospace;fill:#536b5e}.tag{font:13px 'DM Mono',monospace;fill:#77857a;letter-spacing:1px}.panel-title{font:700 22px 'DM Sans',sans-serif;fill:#234a3c}.panel-note{font:14px 'DM Sans',sans-serif;fill:#77857a}
    </style>
    <rect width="520" height="550" fill="#f0f2ea"/>
    <text x="260" y="42" text-anchor="middle" class="panel-title">PLOT OVERVIEW</text>
    <text x="260" y="65" text-anchor="middle" class="panel-note">Measured plot and centered house footprint · one floor</text>
    <text x="${plotX + plotW / 2}" y="${plotY - 20}" text-anchor="middle" class="dim">${fmt(plotWidth, 1)} m · width</text>
    <text x="${plotX - 20}" y="${plotY + plotH / 2}" text-anchor="middle" class="dim" transform="rotate(-90 ${plotX - 20} ${plotY + plotH / 2})">${fmt(plotDepth, 1)} m · depth</text>
    <rect x="${plotX}" y="${plotY}" width="${plotW}" height="${plotH}" rx="3" fill="#e7ede2" stroke="#bd8a54" stroke-width="3" stroke-dasharray="9 6"/>
    <rect x="${houseX}" y="${houseY}" width="${houseW}" height="${houseH}" rx="2" fill="#dceee6" stroke="#4f7968" stroke-width="3"/>
    <text x="${plotX + plotW / 2}" y="${Math.min(plotY + plotH + 25, 525)}" text-anchor="middle" class="tag">LAND AREA · ${fmt(plotWidth * plotDepth, 1)} m²</text>
    <text x="${houseX + houseW / 2}" y="${houseY + houseH / 2}" text-anchor="middle" class="panel-note">HOUSE FOOTPRINT</text>
  `;
  byId("plan-caption").textContent = "Scaled plot overview · house footprint · one floor shown";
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
