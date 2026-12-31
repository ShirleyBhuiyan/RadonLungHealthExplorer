/* Radon & Lung Health Explorer — CSE 332 Capstone
   Runs the dashboard calculations in the browser using D3 v3.
*/
(function () {
  // Defines the measures and settings for all six views.
  var METRICS = {
    lung_cancer_incidence_rate: {
      label: "Lung Cancer Incidence Rate",
      unit: "per 100,000 people",
      digits: 1
    },
    lung_cancer_death_rate: {
      label: "Lung Cancer Death Rate",
      unit: "per 100,000 people",
      digits: 1
    },
    asthma_pct: {
      label: "Adult Asthma Prevalence",
      unit: "%",
      digits: 1
    },
    copd_pct: {
      label: "COPD Prevalence",
      unit: "%",
      digits: 1
    },
    smoking_pct: {
      label: "Adult Smoking Prevalence",
      unit: "%",
      digits: 1
    }
  };
  var PROFILE = ["smoking_pct", "asthma_pct", "copd_pct", "lung_cancer_incidence_rate", "lung_cancer_death_rate"];
  var PROFILE_SHORT_LABELS = ["SP", "AP", "CO", "LCI", "LCD"];
  var CORRELATION_COLORS = ["#C99659", "#F6F4E9", "#9987B3"];
  var stateNames = {
    "01": "AL",
    "02": "AK",
    "04": "AZ",
    "05": "AR",
    "06": "CA",
    "08": "CO",
    "09": "CT",
    "10": "DE",
    "11": "DC",
    "12": "FL",
    "13": "GA",
    "15": "HI",
    "16": "ID",
    "17": "IL",
    "18": "IN",
    "19": "IA",
    "20": "KS",
    "21": "KY",
    "22": "LA",
    "23": "ME",
    "24": "MD",
    "25": "MA",
    "26": "MI",
    "27": "MN",
    "28": "MS",
    "29": "MO",
    "30": "MT",
    "31": "NE",
    "32": "NV",
    "33": "NH",
    "34": "NJ",
    "35": "NM",
    "36": "NY",
    "37": "NC",
    "38": "ND",
    "39": "OH",
    "40": "OK",
    "41": "OR",
    "42": "PA",
    "44": "RI",
    "45": "SC",
    "46": "SD",
    "47": "TN",
    "48": "TX",
    "49": "UT",
    "50": "VT",
    "51": "VA",
    "53": "WA",
    "54": "WV",
    "55": "WI",
    "56": "WY"
  };
  var stateFullNames = {
    AL: "Alabama",
    AK: "Alaska",
    AZ: "Arizona",
    AR: "Arkansas",
    CA: "California",
    CO: "Colorado",
    CT: "Connecticut",
    DE: "Delaware",
    DC: "District of Columbia",
    FL: "Florida",
    GA: "Georgia",
    HI: "Hawaii",
    ID: "Idaho",
    IL: "Illinois",
    IN: "Indiana",
    IA: "Iowa",
    KS: "Kansas",
    KY: "Kentucky",
    LA: "Louisiana",
    ME: "Maine",
    MD: "Maryland",
    MA: "Massachusetts",
    MI: "Michigan",
    MN: "Minnesota",
    MS: "Mississippi",
    MO: "Missouri",
    MT: "Montana",
    NE: "Nebraska",
    NV: "Nevada",
    NH: "New Hampshire",
    NJ: "New Jersey",
    NM: "New Mexico",
    NY: "New York",
    NC: "North Carolina",
    ND: "North Dakota",
    OH: "Ohio",
    OK: "Oklahoma",
    OR: "Oregon",
    PA: "Pennsylvania",
    RI: "Rhode Island",
    SC: "South Carolina",
    SD: "South Dakota",
    TN: "Tennessee",
    TX: "Texas",
    UT: "Utah",
    VT: "Vermont",
    VA: "Virginia",
    WA: "Washington",
    WV: "West Virginia",
    WI: "Wisconsin",
    WY: "Wyoming"
  };
  var rows = [],
    stateFeatures = [],
    selectedStates = [],
    brushedFips = null;

  var tooltipSize = null;
  var pcaResultCache = null,
    pcaCacheStateKey = null,
    resizeTimer = null;
  var mapMetric = "radon_zone_1",
    barMetric = "lung_cancer_incidence_rate";
  var selectedZone = "all";
  var scatterXMetric = "epa_radon_zone",
    scatterYMetric = "lung_cancer_incidence_rate";

  // Scatter, PCA and profiles share zone colors. Bars use their own palette.
  var clusterColor = d3.scale.ordinal().domain([1, 2, 3]).range(["#D45087", "#E69F00", "#0072B2"]);
  var barColor = d3.scale.ordinal().domain([1, 2, 3]).range(["#CD8D79", "#D9D18C", "#AEBB7D"]);
  var breakdown = "none";
  var bands = {
    setting: ["Urban", "Rural"],
    income: ["Under $60k", "$60k+"],
    poverty: ["Under 15%", "15%+"],
    none: ["All"]
  };
  var groupColors = ["#788D59", "#C47760", "#96938D"];
  var shortNames = {
    epa_radon_zone: "Radon zone",
    lung_cancer_incidence_rate: "Cancer incidence",
    lung_cancer_death_rate: "Cancer death rate",
    asthma_pct: "Asthma",
    copd_pct: "COPD",
    smoking_pct: "Smoking",
    poverty_pct: "Poverty",
    median_income: "Median income"
  };
  var zoneKey = "epa_radon_zone";
  var metrics = PROFILE.concat(["poverty_pct", "median_income"]);
  METRICS.poverty_pct = {
    label: "Poverty rate",
    unit: "%"
  };
  METRICS.median_income = {
    label: "Median household income",
    unit: "USD"
  };
  var parallelOrder = PROFILE.slice();
  var axisRanges = {};
  var parallelSelection = null;
  var RADON_MAP_METRICS = {
    radon_zone_1: {
      label: "Zone 1 Counties (Highest Potential)",
      zone: 1
    },
    radon_zone_2: {
      label: "Zone 2 Counties (Moderate Potential)",
      zone: 2
    },
    radon_zone_3: {
      label: "Zone 3 Counties (Lowest Potential)",
      zone: 3
    }
  };
  var mapPalettes = {
    lung_cancer_incidence_rate: ["#E7F0F7", "#176B87"],
    lung_cancer_death_rate: ["#FCEBDD", "#B45309"],
    asthma_pct: ["#EEEAF6", "#665191"],
    copd_pct: ["#E1F2EF", "#087E72"],
    smoking_pct: ["#F8E8ED", "#A23B5A"],
    radon_zone_1: ["#F3E6E0", "#B96F61"],
    radon_zone_2: ["#FBF4DA", "#BB8006"],
    radon_zone_3: ["#EDF4DF", "#6E795D"]
  };
  var fmt = d3.format(",.1f");
  // Finds an element by ID.
  var $ = function (id) {
    return document.getElementById(id);
  };

  // Treats missing and invalid values as null.
  function number(v) {
    if (v == null || (typeof v === "string" && !v.trim())) return null;
    return Number.isFinite(+v) ? +v : null;
  }
  function metricValue(d, key) {
    return number(d[key]);
  }
  function formatValue(value, key) {
    if (value === null || !isFinite(value)) return "Unavailable";
    if (key === zoneKey) return "Zone " + value;
    if (key === "median_income") return "$" + d3.format(",.0f")(value);
    if (METRICS[key].unit === "%") return fmt(value) + "%";
    return fmt(value);
  }
  function unit(key) {
    if (key === "median_income") return "USD";
    if (METRICS[key].unit === "%") return "%";
    return "per 100k";
  }

  // Applies the same grouping rules to filters, legends and means.
  function groupIndex(d, key) {
    if (key === "none") return 0;
    if (key === "setting") return d.rucc_2023 <= 3 ? 0 : 1;
    var value = d.median_income;
    var threshold = 60000;
    if (key === "poverty") {
      value = d.poverty_pct;
      threshold = 15;
    }
    if (value === null) return 2;
    return value < threshold ? 0 : 1;
  }
  function contextMatches(d) {
    var type = $("setting").value;
    if (type === "metro" && d.rucc_2023 > 3) return false;
    if (type === "rural" && d.rucc_2023 <= 3) return false;
    var values = ["low", "high", "missing"];
    for (var key of ["income", "poverty"]) {
      var choice = $(key).value;
      if (choice !== "all" && choice !== values[groupIndex(d, key)]) return false;
    }
    return true;
  }
  function countyBase() {
    return rows.filter(function (d) {
      return contextMatches(d) && (!selectedStates.length || selectedStates.indexOf(d.state) !== -1);
    });
  }
  // Applies state, context, zone and brush filters.
  function activeRows() {
    var data = countyBase();
    if (selectedZone !== "all") data = data.filter(function (d) {
      return String(d.epa_radon_zone) === selectedZone;
    });
    if (brushedFips) data = data.filter(function (d) {
      return brushedFips[d.fips];
    });
    return data;
  }
  // Keeps all three zones available for comparison in the bars.
  function barRows() {
    var data = countyBase();
    if (brushedFips) data = data.filter(function (d) {
      return brushedFips[d.fips];
    });
    return data;
  }
  function mapLabel() {
    return RADON_MAP_METRICS[mapMetric] ? RADON_MAP_METRICS[mapMetric].label : METRICS[mapMetric].label;
  }
  function formatMapValue(value) {
    return RADON_MAP_METRICS[mapMetric] ? value === null ? "Not available" : fmt(value) + "% of counties" : formatValue(value, mapMetric);
  }
  // Calculates population-weighted state averages for the health map.
  function weightedMean(data, key) {
    var n = 0,
      den = 0;
    data.forEach(function (d) {
      var v = metricValue(d, key);
      if (v !== null && isFinite(v)) {
        n += v * (+d.population || 0);
        den += +d.population || 0;
      }
    });
    return den ? n / den : null;
  }
  // Excludes missing values and returns null when no county reports a value.
  function mean(data, key) {
    var vals = data.map(function (d) {
      return metricValue(d, key);
    }).filter(function (v) {
      return v !== null && isFinite(v);
    });
    return vals.length ? d3.mean(vals) : null;
  }
  // Updates summary counts and selected states.
  function setStatus() {
    $("clear-only").hidden = !brushedFips;
    // Shows the active filter count when the panel closes.
    var applied = 0;
    ["setting", "income", "poverty"].forEach(function (id) {
      if ($(id).value !== "all") applied++;
    });
    $("filters-toggle").textContent = applied ? "County filters (" + applied + ")" : "County filters";
    $("clear-selection").disabled = !selectedStates.length;
    $("state-picker").options[0].text = selectedStates.length ? selectedStates.length + " selected" : "All states";
    for (var opt of $("state-picker").options) {
      if (opt.value) opt.text = (selectedStates.includes(opt.value) ? "✓ " : "") + stateFullNames[opt.value];
    }
    var base = countyBase(),
      active = activeRows();
    var selectedSummary = $("selected-states");
    $("county-count").textContent = active.length.toLocaleString();
    $("state-count").textContent = selectedStates.length ? selectedStates.length : "51";
    $("record-count").textContent = base.length.toLocaleString();
    if (selectedStates.length) {
      var names = selectedStates.map(function (code) {
        return stateFullNames[code] || code;
      });
      selectedSummary.textContent = "Selected states (" + names.length + "): " + names.join(", ");
      selectedSummary.title = names.join(", ");
      selectedSummary.style.display = "block";
    } else {
      selectedSummary.textContent = "";
      selectedSummary.removeAttribute("title");
      selectedSummary.style.display = "none";
    }
  }
  // Toggles a state and clears the county brush.
  function stateToggle(code) {
    var i = selectedStates.indexOf(code);
    if (i === -1) selectedStates.push(code);else selectedStates.splice(i, 1);
    brushedFips = null;
    renderAll();
  }
  // Clears selected states and the county brush.
  function resetMap() {
    selectedStates = [];
    brushedFips = null;
    renderAll();
  }
  // Synchronizes the zone filter across views.
  function selectZone(zone) {
    selectedZone = String(zone);
    brushedFips = null; // A fresh zone selection starts a new county investigation.
    $("scatter-zone-filter").value = selectedZone;
    $("parallel-zone-filter").value = selectedZone;
    if (selectedZone !== "all") {
      mapMetric = "radon_zone_" + selectedZone;
      $("map-metric").value = mapMetric;
    }
    renderAll();
  }

  // Resets the axes, map, grouping and filters.
  function clearAll() {
    selectedStates = [];
    selectedZone = "all";
    brushedFips = null;
    parallelOrder = PROFILE.slice();
    ["bundle-strength", "bundle-smooth"].forEach(function (id) {
      $(id).value = $(id).defaultValue;
      $(id).nextElementSibling.value = $(id).value + "%";
    });
    mapMetric = "radon_zone_1";
    barMetric = "lung_cancer_incidence_rate";
    scatterXMetric = zoneKey;
    scatterYMetric = barMetric;
    breakdown = "none";
    document.querySelectorAll("select").forEach(function (menu) {
      menu.selectedIndex = 0;
    });
    $("bar-metric").value = barMetric;
    $("scatter-y-metric").value = scatterYMetric;
    renderAll();
  }
  function addOption(id, key, label) {
    $(id).add(new Option(label, key));
  }
  // Checks the current motion preference.
  function motionAllowed() {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setupControls() {
    $("sources-button").onclick = function () {
      hideTip();
      $("sources").showModal();
      $("sources").scrollTop = 0;
    };
    addOption("state-picker", "", "All states");
    Object.keys(stateFullNames).sort().forEach(function (key) {
      addOption("state-picker", key, stateFullNames[key]);
    });
    $("state-picker").onchange = function () {
      var code = this.value;
      this.value = "";
      if (code) stateToggle(code);else resetMap();
    };
    $("parallel-zone-filter").innerHTML = $("scatter-zone-filter").innerHTML;
    ["High", "Moderate", "Low"].forEach(function (label, i) {
      addOption("map-metric", "radon_zone_" + (i + 1), "Zone " + (i + 1) + " · " + label);
    });
    addOption("scatter-x-metric", zoneKey, "Radon zone");
    metrics.forEach(function (key) {
      addOption("scatter-x-metric", key, shortNames[key]);
      addOption("scatter-y-metric", key, shortNames[key]);
      addOption("bar-metric", key, shortNames[key]);
      if (PROFILE.includes(key)) addOption("map-metric", key, shortNames[key]);
    });
    $("scatter-y-metric").value = scatterYMetric;
    $("bar-metric").value = barMetric;
    $("map-metric").onchange = function () {
      mapMetric = this.value;
      drawMap();
    };
    $("bar-metric").onchange = function () {
      barMetric = this.value;
      drawBar();
    };
    $("scatter-x-metric").onchange = function () {
      scatterXMetric = this.value;
      drawScatter();
    };
    $("scatter-y-metric").onchange = function () {
      scatterYMetric = this.value;
      drawScatter();
    };
    $("breakdown").onchange = function () {
      breakdown = this.value;
      drawScatter();
      drawBar();
    };
    $("profile-group").onchange = drawParallel;
    var settings = $("bundle-settings");
    var toggle = $("bundle-toggle");
    // Keeps older cached markup from opening a native popover over the charts.
    toggle.removeAttribute("popovertarget");
    settings.removeAttribute("popover");
    settings.hidden = true;
    toggle.setAttribute("aria-controls", settings.id);
    toggle.setAttribute("aria-expanded", "false");
    toggle.onclick = function () {
      settings.hidden = !settings.hidden;
      this.setAttribute("aria-expanded", String(!settings.hidden));
      drawParallel();
    };
    $("clear-ranges").onclick = function () {
      brushedFips = null;
      renderAll();
    };
    $("matrix-set").onchange = drawCorrelation;
    $("scatter-zone-filter").onchange = $("parallel-zone-filter").onchange = function () {
      selectZone(this.value);
    };
    ["setting", "poverty", "income"].forEach(function (key) {
      $(key).onchange = function () {
        brushedFips = null;
        renderAll();
      };
    });
    $("filters-toggle").onclick = function () {
      $("filters").hidden = !$("filters").hidden;
      this.setAttribute("aria-expanded", String(!$("filters").hidden));
      fitCharts();
    };
    $("clear-selection").onclick = resetMap;
    $("clear-brush").onclick = clearAll;
    $("clear-only").onclick = function () {
      brushedFips = null;
      renderAll();
    };
    $("guide").onclick = function () {
      $("help").showModal();
    };
    $("records").onclick = function () {
      $("query").value = "";
      showTable();
      $("details").showModal();
      $("query").focus();
    };
    $("query").oninput = showTable;
    $("download").onclick = downloadRows;
    drawKey($("pca-zone-color-key"), ["Zone 1", "Zone 2", "Zone 3"], clusterColor.range());
  }
  function drawKey(container, labels, colors) {
    container.textContent = "";
    labels.forEach(function (label, i) {
      var item = document.createElement("span");
      var dot = document.createElement("i");
      item.className = "zone-key-item";
      dot.className = "zone-swatch";
      dot.style.background = colors[i];
      item.append(dot, label);
      container.append(item);
    });
  }
  // Converts local TopoJSON boundaries to GeoJSON features.
  // This decoder handles the Polygon and MultiPolygon geometries in this file.
  function topologyToFeatures(topology) {
    var transform = topology.transform;
    var decodedArcs = topology.arcs.map(function (arc) {
      var x = 0,
        y = 0;
      return arc.map(function (point) {
        x += point[0];
        y += point[1];
        return [x * transform.scale[0] + transform.translate[0], y * transform.scale[1] + transform.translate[1]];
      });
    });
    function getArc(index) {
      var points = decodedArcs[index < 0 ? ~index : index].slice();
      if (index < 0) points.reverse();
      return points;
    }
    function joinRing(indexes) {
      var ring = [];
      indexes.forEach(function (index, i) {
        var points = getArc(index);
        if (i > 0) points.shift();
        ring = ring.concat(points);
      });
      return ring;
    }
    function convertPolygon(arcGroups) {
      return arcGroups.map(joinRing);
    }
    return topology.objects.states.geometries.map(function (geometry) {
      var converted;
      if (geometry.type === "Polygon") {
        converted = {
          type: "Polygon",
          coordinates: convertPolygon(geometry.arcs)
        };
      } else if (geometry.type === "MultiPolygon") {
        converted = {
          type: "MultiPolygon",
          coordinates: geometry.arcs.map(convertPolygon)
        };
      } else {
        return null;
      }
      return {
        type: "Feature",
        id: geometry.id,
        properties: geometry.properties || {},
        geometry: converted
      };
    }).filter(function (feature) {
      return feature !== null;
    });
  }

  // Displays tooltip content as plain text and tracks size changes.
  function setTooltipText(value) {
    var tip = $("tooltip");
    // Treats dataset values as text rather than HTML.
    var text = String(value).replace(/<br\s*\/?\s*>/gi, "\n").replace(/<\/?b>/gi, "");
    if (tip.textContent !== text) {
      tip.textContent = text;
      tooltipSize = null;
    }
    tip.style.whiteSpace = "pre-line";
    tip.style.display = "block";
  }

  // Returns the chart SVG and current panel dimensions.
  function panelSvg(id) {
    var node = $(id),
      svg = d3.select(node).select("svg");
    var w = Math.max(1, node.clientWidth || 400),
      h = Math.max(1, node.clientHeight || 230);
    if (svg.empty()) svg = d3.select(node).append("svg");
    svg.attr("width", w).attr("height", h);
    return {
      svg: svg,
      w: w,
      h: h
    };
  }
  // Sets up a high-resolution canvas for scatter and PCA points.
  function pointCanvas(id, w, h) {
    var node = $(id),
      canvas = node.querySelector("canvas.point-cloud");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "point-cloud";
      canvas.setAttribute("aria-hidden", "true");
      node.insertBefore(canvas, node.firstChild);
      function settleDots() {
        if (canvas.finishMotion) canvas.finishMotion();
      }
      node.addEventListener("pointerdown", settleDots, true);
      node.addEventListener("pointermove", settleDots, true);
      window.addEventListener("beforeprint", settleDots);
    }
    // A new selection or an empty plot replaces any pending animation.
    window.cancelAnimationFrame(canvas.frame);
    window.clearTimeout(canvas.deadline);
    canvas.finishMotion = null;
    var ratio = window.devicePixelRatio || 1,
      pixelWidth = Math.round(w * ratio),
      pixelHeight = Math.round(h * ratio);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    var context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas rendering is unavailable for " + id);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, w, h);
    return context;
  }
  // Tracks each county’s last position for the next animation.
  // Scatter and PCA have separate canvases and separate animation frames.
  function drawPointCloud(context, data, offsetX, offsetY, xValue, yValue, radius, color, opacity) {
    var canvas = context.canvas;
    var previous = canvas.points || {};
    var dots = [];
    var changed = false;
    canvas.points = {};

    data.forEach(function (d) {
      var x = offsetX + xValue(d);
      var y = offsetY + yValue(d);
      var old = previous[d.fips] || {x: x, y: y, size: 0, alpha: 0, fill: color(d)};
      var dot = {
        id: d.fips,
        start: old,
        end: {x: x, y: y, size: radius(d), alpha: opacity(d), fill: color(d)}
      };
      // Blends colors only when a point changes color.
      if (old.fill !== dot.end.fill) dot.mix = d3.interpolateRgb(old.fill, dot.end.fill);
      if (old.x !== x || old.y !== y || old.alpha !== dot.end.alpha ||
          old.size !== dot.end.size || dot.mix) changed = true;
      dots.push(dot);
      canvas.points[d.fips] = {};
    });

    function paint(progress) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.save();
      context.strokeStyle = "#fffef8";
      context.lineWidth = .5;
      dots.forEach(function (dot) {
        var a = dot.start, b = dot.end;
        var x = a.x + (b.x - a.x) * progress;
        var y = a.y + (b.y - a.y) * progress;
        var size = a.size + (b.size - a.size) * progress;
        context.globalAlpha = a.alpha + (b.alpha - a.alpha) * progress;
        context.fillStyle = dot.mix ? dot.mix(progress) : b.fill;
        // Resumes from this frame if another filter interrupts the animation.
        var current = canvas.points[dot.id];
        current.x = x;
        current.y = y;
        current.alpha = context.globalAlpha;
        current.size = size;
        current.fill = dot.mix && progress < 1 ? context.fillStyle : b.fill;
        context.beginPath();
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      });
      context.restore();
    }

    // Finishes the animation before checking hover and brush positions.
    function finish() {
      window.cancelAnimationFrame(canvas.frame);
      window.clearTimeout(canvas.deadline);
      canvas.finishMotion = null;
      paint(1);
    }
    if (!changed || !motionAllowed()) {
      paint(1);
      return;
    }
    var started = performance.now();
    function tick(now) {
      var time = Math.max(0, (now - started) / 380);
      if (time >= 1 || !motionAllowed()) {
        finish();
        return;
      }
      paint(1 - Math.pow(1 - time, 3));
      canvas.frame = window.requestAnimationFrame(tick);
    }
    // Some browsers throttle animation frames on inactive tabs.
    // Ensures the final chart appears even if animation frames slow down.
    canvas.finishMotion = finish;
    canvas.deadline = window.setTimeout(finish, 450);
    paint(0);
    canvas.frame = window.requestAnimationFrame(tick);
  }
  // Shows a status message and removes it when data becomes available.
  function chartMessage(svg, text, w, h) {
    var messages = svg.selectAll("text.chart-message").data(text ? [text] : []);
    messages.exit().remove();
    messages.enter()
      .append("text")
      .attr("class", "chart-message")
      .attr("x", w / 2)
      .attr("y", h / 2)
      .attr("text-anchor", "middle")
      .style("opacity", 0);
    messages = svg.selectAll("text.chart-message").attr("x", w / 2).attr("y", h / 2).text(function (d) {
      return d;
    });
    messages.style("opacity", 1);
  }
  // Adds tooltips and pointer tracking to SVG elements.
  function addTip(sel, htmlFn) {
    sel.on("mouseover", function (d) {
      showTip(d3.event, htmlFn(d));
    }).on("mousemove", function () {
      moveTip(d3.event);
    }).on("mouseout", function () {
      $("tooltip").style.display = "none";
    });
  }
  // Draws the state map, selection controls and legend.
  function drawMap() {
    var radonMetric = RADON_MAP_METRICS[mapMetric];
    $("map-subtitle").textContent = radonMetric ? "Share of each state's counties in Zone " + radonMetric.zone : "Population-weighted mean · gray = unavailable";
    $("map-footnote").textContent = radonMetric ? "County radon potential, not home exposure. Dashed borders mark states with brushed counties." : "Select states to filter views; averages exclude missing values. Dashed borders mark states with brushed counties.";
    var p = panelSvg("map-chart"),
      svg = p.svg,
      w = p.w,
      h = p.h;
    if (!stateFeatures.length) {
      chartMessage(svg, "Loading state boundaries…", w, h);
      return;
    }
    chartMessage(svg, null, w, h);
    // Uses all counties in each state to calculate radon percentages.
    var data = radonMetric ? rows : countyBase(),
      countiesByState = d3.nest().key(function (d) { return d.state; }).map(data),
      byState = {};
    Object.keys(stateNames).forEach(function (id) {
      var code = stateNames[id],
        group = countiesByState[code] || [];
      byState[code] = radonMetric ? group.length ? 100 * group.filter(function (d) {
        return d.epa_radon_zone === radonMetric.zone;
      }).length / group.length : null : weightedMean(group, mapMetric);
    });
    // Brushing outlines the states containing selected counties without altering state summaries.
    var brushedByState = {};
    if (brushedFips) activeRows().forEach(function (d) {
      brushedByState[d.state] = (brushedByState[d.state] || 0) + 1;
    });
    var values = Object.keys(byState).map(function (k) {
      return byState[k];
    }).filter(function (v) {
      return v !== null;
    });
    var extent = radonMetric ? [0, 100] : d3.extent(values);
    // Shows a single value when the state averages have no range.
    var hasRange = !!radonMetric || (values.length > 0 && extent[0] !== extent[1]);
    var palette = mapPalettes[mapMetric],
      scale = hasRange ? d3.scale.linear().domain(extent).range(palette).interpolate(d3.interpolateLab) : function () { return palette[0]; };
    var projection = d3.geo.albersUsa().translate([w / 2, (h - 23) / 2]).scale(Math.min(w * 1.04, (h - 26) * 1.58));
    var path = d3.geo.path().projection(projection);
    var paths = svg.selectAll("path.state").data(stateFeatures, function (f) {
      return f.id;
    });
    paths.exit().style("opacity", 0).remove();
    paths.enter()
      .append("path")
      .attr("class", "state")
      .attr("d", path)
      .style("fill", palette[0])
      .style("opacity", 0);
    function codeFor(f) {
      return stateNames[("0" + f.id).slice(-2)];
    }
    function stateTip(code) {
      var name = stateFullNames[code] || code,
        detail = name + "<br>" + mapLabel() + ": " + formatMapValue(byState[code]);
      if (radonMetric) {
        var all = countiesByState[code];
        detail += "<br>Counties: " + all.length;
        [1, 2, 3].forEach(function (zone) {
          var count = all.filter(function (d) {
            return d.epa_radon_zone === zone;
          }).length;
          detail += "<br>Zone " + zone + ": " + (all.length ? (100 * count / all.length).toFixed(1) : "0.0") + "% (" + count + ")";
        });
      }
      if (brushedFips) detail += "<br>Brushed counties in state: " + (brushedByState[code] || 0);
      return detail;
    }
    paths = svg.selectAll("path.state").attr("d", path).classed("selected", function (f) {
      return selectedStates.indexOf(codeFor(f)) !== -1;
    }).classed("brushed", function (f) {
      return !!brushedByState[codeFor(f)];
    }).attr("tabindex", function (f) {
      return codeFor(f) ? 0 : null;
    }).attr("role", function (f) {
      return codeFor(f) ? "button" : null;
    }).attr("aria-label", function (f) {
      var code = codeFor(f);
      return code ? stateTip(code).replace(/<br>/g, "; ") : null;
    }).attr("aria-pressed", function (f) {
      var code = codeFor(f);
      return code ? String(selectedStates.indexOf(code) !== -1) : null;
    }).on("click", function (f) {
      var code = codeFor(f);
      if (code) stateToggle(code);
    }).on("keydown", function (f) {
      var code = codeFor(f);
      if (code && (d3.event.key === "Enter" || d3.event.key === " " || d3.event.keyCode === 13 || d3.event.keyCode === 32)) {
        d3.event.preventDefault();
        stateToggle(code);
      }
    }).on("mouseover", function (f) {
      var code = codeFor(f);
      if (code) showTip(d3.event, stateTip(code));
    }).on("mousemove", function () {
      moveTip(d3.event);
    }).on("mouseout", hideTip);
    paths.style("fill", function (f) {
      var v = byState[codeFor(f)];
      return v === null || v === undefined ? "#E6E2D2" : scale(v);
    }).style("opacity", 1);
    var defs = svg.selectAll("defs.map-defs").data([null]);
    defs.enter().append("defs").attr("class", "map-defs");
    var grad = svg.select("defs.map-defs").selectAll("linearGradient").data([null]);
    grad.enter().append("linearGradient").attr("id", "map-gradient");
    var stops = svg.select("#map-gradient").selectAll("stop").data(palette);
    stops.enter().append("stop").attr("offset", function (d, i) {
      return i * 100 + "%";
    }).style("stop-color", function (d) {
      return d;
    });
    stops.style("stop-color", function (d) {
      return d;
    });
    var lg = svg.selectAll("g.map-legend").data([null]);
    lg.enter().append("g").attr("class", "map-legend");
    lg.attr("transform", "translate(12," + (h - 18) + ")");
    var legendRect = lg.selectAll("rect").data([null]);
    legendRect.enter().append("rect").attr("width", 95).attr("height", 7).style("fill", "url(#map-gradient)");
    var legendText = lg.selectAll("text").data([null]);
    legendText.enter().append("text").attr("class", "small-label").attr("x", 102).attr("y", 8).style("opacity", 0);
    var legendLabel;
    if (radonMetric) legendLabel = w < 250 ? "0–100%" : "0–100% of state counties";
    else if (!values.length) legendLabel = "No reporting counties";
    else {
      legendLabel = formatMapValue(extent[0]);
      if (hasRange) legendLabel += " — " + formatMapValue(extent[1]);
      if (unit(mapMetric) !== "%") legendLabel += " per 100k";
    }
    lg.select("rect").style("display", hasRange ? null : "none");
    legendText = lg.select("text.small-label").attr("x", hasRange ? 102 : 0).text(legendLabel);
    legendText.style("opacity", 1);
  }

  // Each bar contains the mean of reporting counties in one zone and group.
  function drawBar() {
    var panel = panelSvg("bar-chart");
    var svg = panel.svg;
    // Saves current bar heights before rebuilding the chart.
    var oldBars = {};
    svg.selectAll(".bar").each(function (d) {
      oldBars[d.zone + d.label] = this.getBoundingClientRect().height;
    });
    svg.selectAll("*").remove();
    var width = panel.w - 66;
    var height = panel.h - 73;
    var plot = svg.append("g").attr("transform", "translate(54,15)");
    var base = barRows();
    var groups = [];
    var names = bands[breakdown];
    [1, 2, 3].forEach(function (zone) {
      names.forEach(function (label, index) {
        var reporting = base.filter(function (d) {
          return d.epa_radon_zone === zone && groupIndex(d, breakdown) === index && d[barMetric] !== null;
        });
        groups.push({
          zone: zone,
          label: label,
          group: index,
          n: reporting.length,
          value: mean(reporting, barMetric)
        });
      });
    });
    // Starts the scale at zero to keep bar lengths proportional.
    var max = d3.max(groups, function (d) {
      return d.value;
    }) || 1;
    var y = d3.scale.linear().domain([0, max * 1.15]).nice().range([height, 0]);
    var axis = d3.svg.axis().scale(y).orient("left").ticks(4).tickSize(5).tickPadding(4);
    axis.tickFormat(function (value) {
      if (barMetric === "median_income") return "$" + value / 1000 + "k";
      return value + (unit(barMetric) === "%" ? "%" : "");
    });
    plot.append("g").attr("class", "axis grid").call(axis);
    var band = width / 3;
    // Centers each zone label under its bars.
    var zones = d3.scale.ordinal().domain([1, 2, 3]).rangeBands([0, width]);
    var zoneAxis = d3.svg.axis().scale(zones).orient("bottom")
      .tickFormat(function (zone) { return "Zone " + zone; });
    plot.append("g").attr("class", "axis bar-x-axis")
      .attr("transform", "translate(0," + height + ")").call(zoneAxis);
    plot.append("text").attr("class", "axis-label")
      .attr("text-anchor", "middle").attr("x", width / 2).attr("y", height + 46)
      .text("EPA Radon Zone");

    var measure = METRICS[barMetric].label;
    if (height < 160) measure = shortNames[barMetric];
    plot.append("text").attr("class", "axis-label")
      .attr("text-anchor", "middle").attr("transform", "rotate(-90)")
      .attr("x", -height / 2).attr("y", -42).text(measure);
    var barWidth = band * .66 / names.length;
    groups.forEach(function (d) {
      var x = (d.zone - 1) * band + band * .17 + d.group * barWidth;
      var top = d.value === null ? height : y(d.value);
      var color = breakdown === "none" ? barColor(d.zone) : groupColors[d.group];
      var info = "Zone " + d.zone + " · " + d.label + "<br>" + shortNames[barMetric] + " (" + unit(barMetric) + ")<br>Mean " + formatValue(d.value, barMetric) + "<br>" + d.n + " reporting counties";
      function toggle() {
        selectZone(selectedZone === String(d.zone) ? "all" : d.zone);
        var target = $("bar-chart").querySelectorAll(".bar")[(d.zone - 1) * names.length + d.group];
        target.focus({
          preventScroll: true
        });
      }
      var rect = plot.append("rect").datum(d)
        .attr("class", "bar")
        .attr("x", x + 1)
        .attr("y", top)
        .attr("width", barWidth - 2)
        .attr("height", height - top)
        .attr("fill", color)
        .attr("rx", 0)
        .attr("role", "button")
        .attr("tabindex", d.n ? 0 : -1)
        .attr("aria-label", info.replace(/<br>/g, ", "))
        .attr("aria-pressed", selectedZone === String(d.zone))
        .classed("active-zone", selectedZone === String(d.zone))
        .style("opacity", selectedZone === "all" || selectedZone === String(d.zone) ? 1 : .35)
        .on("click", toggle)
        .on("keydown", function () {
        if (d3.event.key === "Enter" || d3.event.key === " ") {
          d3.event.preventDefault();
          toggle();
        }
      });
      // Moves each label with its bar and keeps the baseline fixed.
      var previousHeight = oldBars[d.zone + d.label];
      var newHeight = height - top;
      var bar = rect.node();
      var animateBar = motionAllowed() && bar.animate && newHeight > 0;
      if (previousHeight === undefined) previousHeight = 0;
      var timing = {duration: 370, easing: "cubic-bezier(.22,.75,.28,1)"};
      if (animateBar) {
        bar.animate([
          {transform: "scaleY(" + previousHeight / newHeight + ")"},
          {transform: "scaleY(1)"}
        ], timing);
      }
      addTip(rect, function () {
        return info;
      });
      var label = d.n ? fmt(d.value) : "—";
      if (d.n && barMetric === "median_income") label = fmt(d.value / 1000) + "k";
      if (d.n && barWidth < 35 && barMetric === "median_income") label = Math.round(d.value / 1000) + "k";
      var valueLabel = plot.append("text")
        .attr("class", "value-label")
        .attr("x", x + barWidth / 2)
        .attr("y", top - 5)
        .attr("text-anchor", "middle")
        .text(label);
      if (animateBar) {
        var distance = newHeight - previousHeight;
        valueLabel.node().animate([
          {transform: "translateY(" + distance + "px)", opacity: .2},
          {transform: "translateY(0)", opacity: 1}
        ], timing);
      }
      plot.append("text")
        .attr("class", "small-label")
        .attr("x", x + barWidth / 2)
        .attr("y", height + 30)
        .attr("text-anchor", "middle")
        .style("font-size", barWidth < 30 ? "8px" : "9px")
        .text("n=" + d.n);
    });
    var note = "County means (" + unit(barMetric) + "). Each n counts reporting counties. Click a bar to filter by zone.";
    if (base.length === 0) {
      note = "No counties match. Clear a filter or the brush.";
    } else if (!groups.some(function (group) { return group.n > 0; })) {
      note = "No reporting counties for this measure and grouping.";
    } else if (breakdown === "income" || breakdown === "poverty") {
      note = "County means (" + unit(barMetric) + "). Missing group values excluded.";
    }
    $("bar-subtitle").textContent = note;
  }
  // Tooltip helpers use the event pointer position and viewport boundaries.
  function showTip(ev, html) {
    setTooltipText(html);
    moveTip(ev);
  }
  function moveTip(ev) {
    var tip = $("tooltip"),
      offset = 12,
      margin = 8,
      x = ev.clientX + offset,
      y = ev.clientY + offset;
    var width = document.documentElement.clientWidth,
      height = document.documentElement.clientHeight;
    if (!tooltipSize || tooltipSize.viewportWidth !== width || tooltipSize.viewportHeight !== height) {
      var rect = tip.getBoundingClientRect();
      tooltipSize = {
        width: rect.width,
        height: rect.height,
        viewportWidth: width,
        viewportHeight: height
      };
    }
    if (x + tooltipSize.width > width - margin) x = ev.clientX - tooltipSize.width - offset;
    if (y + tooltipSize.height > height - margin) y = ev.clientY - tooltipSize.height - offset;
    x = Math.max(margin, Math.min(x, width - tooltipSize.width - margin));
    y = Math.max(margin, Math.min(y, height - tooltipSize.height - margin));
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function hideTip() {
    $("tooltip").style.display = "none";
  }
  // Shared county point color follows EPA radon zone.
  function pointColor(d) {
    return clusterColor(+d.epa_radon_zone);
  }
  // Indexes point locations for faster hover searches.
  function buildPointIndex(data, xValue, yValue) {
    var cellSize = 10,
      cells = {};
    data.forEach(function (d) {
      var x = xValue(d),
        y = yValue(d),
        key = Math.floor(x / cellSize) + ":" + Math.floor(y / cellSize);
      if (!cells[key]) cells[key] = [];
      cells[key].push({
        data: d,
        x: x,
        y: y
      });
    });
    return {
      cellSize: cellSize,
      cells: cells
    };
  }
  function nearestPoint(index, point) {
    var cellX = Math.floor(point[0] / index.cellSize),
      cellY = Math.floor(point[1] / index.cellSize),
      nearest = null,
      best = 100;
    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
      var candidates = index.cells[cellX + dx + ":" + (cellY + dy)] || [];
      candidates.forEach(function (candidate) {
        var x = candidate.x - point[0],
          y = candidate.y - point[1],
          distance = x * x + y * y;
        if (distance < best) {
          best = distance;
          nearest = candidate.data;
        }
      });
    }
    return nearest;
  }
  function addNearestTip(layer, g, index, tooltipFn) {
    var pendingFrame = null,
      latest = null;
    layer.on("mousemove.tooltip", function () {
      latest = {
        point: d3.mouse(g.node()),
        clientX: d3.event.clientX,
        clientY: d3.event.clientY
      };
      if (pendingFrame !== null) return;
      pendingFrame = window.requestAnimationFrame(function () {
        pendingFrame = null;
        if (!latest) return;
        var current = latest;
        latest = null;
        var nearest = nearestPoint(index, current.point);
        if (nearest) showTip(current, tooltipFn(nearest));else hideTip();
      });
    }).on("mouseout.tooltip", function () {
      latest = null;
      if (pendingFrame !== null) {
        window.cancelAnimationFrame(pendingFrame);
        pendingFrame = null;
      }
      hideTip();
    });
  }
  function countyTip(d) {
    var type = d.rucc_2023 <= 3 ? "Urban / metro" : "Rural / nonmetro";
    // Flags geographic estimates in the tooltip.
    var note = "";
    if (d.radon_match === "historical area") note = "<br>Zone from a historical EPA area";
    if (d.state === "CT") note = "<br>Prevalence estimated from planning regions";
    return d.county + ", " + d.state + " · " + d.fips + note + "<br>" + type + " · RUCC " + d.rucc_2023 + " · Zone " + d.epa_radon_zone + "<br>Income " + formatValue(d.median_income, "median_income") + " · Poverty " + formatValue(d.poverty_pct, "poverty_pct");
  }
  function scatterTooltip(d) {
    var tip = countyTip(d);
    Array.from(new Set([scatterXMetric, scatterYMetric])).forEach(function (key) {
      if (PROFILE.includes(key)) tip += "<br>" + shortNames[key] + " (" + unit(key) + ") " + formatValue(d[key], key);
    });
    return tip;
  }
  function pcaTooltip(d) {
    return countyTip(d.source) + "<br>PC1 " + d.pc1.toFixed(2) + " · PC2 " + d.pc2.toFixed(2);
  }

  // Adds space around a single value, such as the rate for DC.
  function numericScale(data, key, range) {
    var limits = d3.extent(data, function (d) {
      return d[key];
    });
    if (limits[0] === limits[1]) {
      var padding = key === "median_income" ? 10000 : 1;
      limits[0] -= padding;
      limits[1] += padding;
    }
    return d3.scale.linear().domain(limits).nice().range(range);
  }
  function drawScatter() {
    var p = panelSvg("scatter-chart");
    p.svg.selectAll("*").remove();
    var ctx = pointCanvas("scatter-chart", p.w, p.h);
    var left = 54,
      top = 10,
      width = p.w - left - 20,
      height = p.h - top - 40;
    var data = countyBase().filter(function (d) {
      return (selectedZone === "all" || selectedZone === String(d.epa_radon_zone)) && d[scatterXMetric] !== null && d[scatterYMetric] !== null;
    });
    $("scatter-subtitle").textContent = data.length.toLocaleString() + " reporting · drag to brush";
    var grouped = scatterXMetric === zoneKey;
    $("scatter-note").textContent = grouped ? "Drag to brush. Horizontal spread separates dots within each zone." : "Each point is one county. Drag to brush a group across views.";
    var labels = bands[breakdown].slice();
    var colors = groupColors;
    if (breakdown === "none") {
      labels = ["Zone 1", "Zone 2", "Zone 3"];
      colors = clusterColor.range();
    } else if (data.some(function (d) {
      return groupIndex(d, breakdown) === 2;
    })) {
      labels.push("Unknown");
    }
    drawKey($("zone-color-key"), breakdown === "none" ? [] : labels.slice(0, 2), colors);
    drawKey($("scatter-key"), labels, colors);
    if (!data.length) {
      ctx.canvas.points = {};
      chartMessage(p.svg, "No reporting counties for this pair", p.w, p.h);
      return;
    }
    var g = p.svg.append("g").attr("transform", "translate(" + left + "," + top + ")");
    var x = numericScale(data, scatterXMetric, [0, width]);
    var y = numericScale(data, scatterYMetric, [height, 0]);
    var xAxis = d3.svg.axis().scale(x).orient("bottom").ticks(5);
    var yAxis = d3.svg.axis().scale(y).orient("left").ticks(5).tickSize(5).tickPadding(4);
    function dollars(v) {
      return "$" + d3.format(".3g")(v / 1000) + "k";
    }
    if (grouped) {
      x.domain([.5, 3.5]);
      xAxis.tickValues([1, 2, 3]).tickFormat(function (v) {
        return "Zone " + v;
      });
    }
    if (scatterXMetric === "median_income") xAxis.ticks(width < 350 ? 3 : 5).tickFormat(dollars);
    if (scatterYMetric === "median_income") yAxis.tickFormat(dollars);
    g.append("g")
      .attr("class", "axis scatter-x-axis")
      .attr("transform", "translate(0," + height + ")")
      .call(xAxis);
    g.append("g").attr("class", "axis grid").call(yAxis);
    var yTitle = shortNames[scatterYMetric];
    if (height < 150) {
      if (scatterYMetric === "lung_cancer_incidence_rate") yTitle = "Incidence";
      if (scatterYMetric === "lung_cancer_death_rate") yTitle = "Mortality";
    }
    var xTitle = grouped ? "EPA zone (1 high, 3 low)" : shortNames[scatterXMetric] + " (" + unit(scatterXMetric) + ")";
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 35)
      .text(xTitle);
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -41)
      .text(yTitle + " (" + unit(scatterYMetric) + ")");

    // Offsets each dot consistently using its county ID.
    // Uses the displayed position for both hovering and brushing.
    function xValue(d) {
      if (!grouped) return d[scatterXMetric];
      var fraction = Number(d.fips) * .61803398875 % 1;
      return d.epa_radon_zone + (fraction - .5) * .69;
    }
    function px(d) {
      return x(xValue(d));
    }
    function py(d) {
      return y(d[scatterYMetric]);
    }
    function color(d) {
      if (breakdown === "none") return pointColor(d);
      return groupColors[groupIndex(d, breakdown)];
    }
    // Alternating draw order avoids covering all counties of one type with another.
    data.sort(function (a, b) {
      return profileSampleHash(a) - profileSampleHash(b);
    });
    if (brushedFips) data.sort(function (a, b) {
      return Number(!!brushedFips[a.fips]) - Number(!!brushedFips[b.fips]);
    });
    drawPointCloud(ctx, data, left, top, px, py, function (d) {
      if (brushedFips && brushedFips[d.fips]) return 3.6;
      return data.length > 1000 ? 2.25 : 3.2;
    }, color, function (d) {
      if (brushedFips) return brushedFips[d.fips] ? 1 : .12;
      return data.length > 1000 ? .65 : .85;
    });
    var brush = d3.svg.brush().x(x).y(y).on("brushend", function () {
      var bounds = brush.extent();
      brushedFips = null;
      if (!brush.empty()) {
        brushedFips = {};
        data.forEach(function (d) {
          var xx = xValue(d),
            yy = d[scatterYMetric];
          if (xx >= bounds[0][0] && xx <= bounds[1][0] && yy >= bounds[0][1] && yy <= bounds[1][1]) {
            brushedFips[d.fips] = true;
          }
        });
      }
      renderAll();
    });
    var layer = g.append("g").attr("class", "brush scatter-brush").call(brush);
    addNearestTip(layer, g, buildPointIndex(data, px, py), scatterTooltip);
  }
  // Calculates Pearson correlation from complete pairs.
  function correlation(a, b) {
    var pairs = [];
    a.forEach(function (d) {
      var x = metricValue(d, b[0]),
        y = metricValue(d, b[1]);
      if (x !== null && y !== null && isFinite(x) && isFinite(y)) pairs.push([x, y]);
    });
    if (pairs.length < 3) return null;
    // Repeated decimals can differ from their floating-point mean by a tiny amount.
    if (pairs.every(function (p) { return p[0] === pairs[0][0]; }) ||
        pairs.every(function (p) { return p[1] === pairs[0][1]; })) return null;
    var mx = d3.mean(pairs, function (p) {
        return p[0];
      }),
      my = d3.mean(pairs, function (p) {
        return p[1];
      }),
      num = 0,
      dx = 0,
      dy = 0;
    pairs.forEach(function (p) {
      num += (p[0] - mx) * (p[1] - my);
      dx += Math.pow(p[0] - mx, 2);
      dy += Math.pow(p[1] - my, 2);
    });
    return dx && dy ? num / Math.sqrt(dx * dy) : null;
  }
  // Describes the strength of a correlation.
  function correlationStrength(r) {
    var value = Math.abs(r);
    if (value < .2) return "Very weak";
    if (value < .4) return "Weak";
    if (value < .6) return "Moderate";
    if (value < .8) return "Strong";
    return "Very strong";
  }
  // Draws the correlation matrix and legend.
  function drawCorrelation() {
    var keys = PROFILE;
    var abbreviations = ["SP", "AP", "CO", "LCI", "LCD"];
    if ($("matrix-set").value === "context") {
      keys = ["smoking_pct", "median_income", "poverty_pct", "lung_cancer_incidence_rate", "lung_cancer_death_rate"];
      abbreviations = ["SP", "$", "Pov", "LCI", "LCD"];
    }
    $("matrix-key").textContent = $("matrix-set").value === "health"
      ? "SP Smoking · AP Asthma · CO COPD · LCI Cancer Incidence · LCD Cancer Death Rate"
      : "SP Smoking · $ Median income · Pov Poverty · LCI Cancer Incidence · LCD Cancer Death Rate";
    // Reuses cells to animate color changes.
    var matrix = $("corr-chart");
    if (matrix.dataset.measure !== $("matrix-set").value) {
      d3.select(matrix).selectAll(".row-label, .matrix-col-label").remove();
      matrix.dataset.measure = $("matrix-set").value;
    }
    var p = panelSvg("corr-chart"),
      svg = p.svg,
      w = p.w,
      h = p.h,
      n = keys.length,
      // Uses shorter labels on narrow panels to leave room for signed values.
      compact = w < 230,
      cell = Math.max(14, Math.min((w - (compact ? 64 : 120)) / n, (h - 57) / n)),
      left = (w - cell * n) / 2,
      top = 18 + Math.max(0, h - 57 - cell * n) / 2;
    var data = activeRows(),
      vals = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) vals.push({
      i: i,
      j: j,
      r: correlation(data, [keys[i], keys[j]])
    });
    var scale = d3.scale.linear().domain([-1, 0, 1]).range(CORRELATION_COLORS).interpolate(d3.interpolateLab);
    var plots = svg.selectAll("g.correlation-plot").data([null]);
    plots.enter().append("g").attr("class", "correlation-plot");
    var g = svg.select("g.correlation-plot").attr("transform", "translate(" + left + "," + top + ")");
    var cells = g.selectAll("rect.matrix-cell").data(vals, function (d) {
      return d.i + ":" + d.j;
    });
    cells.exit().style("opacity", 0).remove();
    cells.enter()
      .append("rect")
      .attr("class", "matrix-cell")
      .attr("width", cell - 2)
      .attr("height", cell - 2)
      .style("fill", "#E5E1D4")
      .style("opacity", 0);
    cells = g.selectAll("rect.matrix-cell");
    cells.attr("x", function (d) {
      return d.j * cell;
    }).attr("y", function (d) {
      return d.i * cell;
    }).attr("width", cell - 2).attr("height", cell - 2).style("fill", function (d) {
      return d.r === null ? "#E5E1D4" : scale(d.r);
    }).style("opacity", 1);
    var valuesText = g.selectAll("text.matrix-value").data(vals, function (d) {
      return d.i + ":" + d.j;
    });
    valuesText.exit().style("opacity", 0).remove();
    valuesText.enter()
      .append("text")
      .attr("class", "matrix-value")
      .attr("text-anchor", "middle")
      .style("opacity", 0);
    valuesText = g.selectAll("text.matrix-value").attr("x", function (d) {
      return d.j * cell + (cell - 2) / 2;
    }).attr("y", function (d) {
      return d.i * cell + cell / 2 + 3;
    }).style("font-size", Math.max(7, Math.min(9, cell * .34)) + "px").text(function (d) {
      return d.r === null ? "—" : d.r.toFixed(2);
    }).each(function () {
      // Fits long values inside their cells.
      this.removeAttribute("textLength");
      if (cell < 23 && this.getComputedTextLength() > cell - 3) {
        this.setAttribute("lengthAdjust", "spacingAndGlyphs");
        this.setAttribute("textLength", cell - 3);
      }
    });
    valuesText.style("opacity", 1);
    var rowLabels = g.selectAll("text.row-label").data(keys, function (d) {
      return d;
    });
    rowLabels.exit().remove();
    rowLabels.enter().append("text").attr("class", "matrix-label row-label").attr("text-anchor", "end");
    rowLabels = g.selectAll("text.row-label").attr("y", function (d, i) {
      return i * cell + cell / 2 + 3;
    });
    rowLabels.attr("x", -6).text(function (key, i) {
      if (compact) return abbreviations[i];
      if (key === "median_income") return "Income";
      if (key === "lung_cancer_incidence_rate") return "Incidence";
      if (key === "lung_cancer_death_rate") return "Death rate";
      return shortNames[key];
    });
    function plotPair(d) {
      scatterXMetric = keys[d.j];
      scatterYMetric = keys[d.i];
      $("scatter-x-metric").value = scatterXMetric;
      $("scatter-y-metric").value = scatterYMetric;
      drawScatter();
    }
    cells.attr("tabindex", 0).attr("role", "button").attr("aria-label", function (d) {
      return "Plot " + shortNames[keys[d.i]] + " vs " + shortNames[keys[d.j]];
    }).on("click", plotPair).on("keydown", function (d) {
      if (d3.event.key === "Enter" || d3.event.key === " ") {
        d3.event.preventDefault();
        plotPair(d);
      }
    });
    var cols = g.selectAll("text.matrix-col-label").data(abbreviations, function (d) {
      return d;
    });
    cols.enter()
      .append("text")
      .attr("class", "matrix-label matrix-col-label")
      .attr("y", -9)
      .attr("text-anchor", "middle");
    g.selectAll("text.matrix-col-label").attr("x", function (d, i) {
      return i * cell + cell / 2;
    }).text(function (d) {
      return d;
    });
    addTip(cells, function (d) {
      var count = data.filter(function (row) {
        return row[keys[d.i]] !== null && row[keys[d.j]] !== null;
      }).length;
      if (d.r === null) return "<b>" + METRICS[keys[d.i]].label + " × " + METRICS[keys[d.j]].label + "</b><br>Correlation: not available<br>Need 3+ pairs with variation. Pairs: " + count + "";
      var first = METRICS[keys[d.i]].label,
        second = METRICS[keys[d.j]].label,
        interpretation = Math.abs(d.r) < .1 ? "Little to no linear association." : d.r > 0 ? "Positive association: higher " + first + " tends to occur with higher " + second + "." : "Negative association: higher " + first + " tends to occur with lower " + second + ".";
      return "<b>" + first + " × " + second + "</b><br>Correlation: " + d.r.toFixed(2) + "<br>Reporting pairs: " + count + "<br>Strength: " + correlationStrength(d.r) + "<br>" + interpretation + "<br>Correlation does not establish causation.";
    });
    var legendWidth = Math.min(100, cell * n),
      legend = svg.selectAll("g.correlation-legend").data([null]);
    legend.enter().append("g").attr("class", "correlation-legend").style("opacity", 0);
    legend = svg.select("g.correlation-legend")
      .attr("transform", "translate(" + (left + (cell * n - legendWidth) / 2) + "," + (top + cell * n + 17) + ")");
    var defs = svg.selectAll("defs.correlation-defs").data([null]);
    defs.enter().append("defs").attr("class", "correlation-defs");
    var gradient = svg.select("defs.correlation-defs").selectAll("linearGradient").data([null]);
    gradient.enter().append("linearGradient").attr("id", "correlation-gradient");
    var stops = svg.select("#correlation-gradient").selectAll("stop").data(CORRELATION_COLORS);
    stops.enter().append("stop").attr("offset", function (d, i) {
      return i * 50 + "%";
    });
    stops = svg.select("#correlation-gradient").selectAll("stop").attr("stop-color", function (d) {
      return d;
    });
    var title = legend.selectAll("text.legend-title").data([null]);
    title.enter()
      .append("text")
      .attr("class", "legend-title")
      .attr("x", legendWidth / 2)
      .attr("y", -3)
      .attr("text-anchor", "middle")
      .text("Correlation (r)");
    legend.select("text.legend-title").attr("x", legendWidth / 2);
    var legendRect = legend.selectAll("rect.legend-gradient").data([null]);
    legendRect.enter().append("rect").attr("class", "legend-gradient").attr("height", 7);
    legend.select("rect.legend-gradient").attr("width", legendWidth).style("fill", "url(#correlation-gradient)");
    var legendLabels = [{
      key: "min",
      label: "−1",
      x: 0,
      anchor: "start"
    }, {
      key: "mid",
      label: "0",
      x: legendWidth / 2,
      anchor: "middle"
    }, {
      key: "max",
      label: "+1",
      x: legendWidth,
      anchor: "end"
    }];
    var legendValues = legend.selectAll("text.legend-value").data(legendLabels, function (d) {
      return d.key;
    });
    legendValues.enter().append("text").attr("class", "legend-value");
    legend.selectAll("text.legend-value").attr("x", function (d) {
      return d.x;
    }).attr("y", 17).attr("text-anchor", function (d) {
      return d.anchor;
    }).text(function (d) {
      return d.label;
    });
    legend.style("opacity", 1);
    $("corr-subtitle").textContent = "Pearson’s r · available county pairs";
  }
  // Hashes each FIPS code for repeatable sampling.
  function profileSampleHash(d) {
    // Keeps the sample independent of CSV row order.
    var hash = 2166136261;
    for (var i = 0; i < d.fips.length; i++) hash = Math.imul(hash ^ d.fips.charCodeAt(i), 16777619);
    return hash >>> 0;
  }
  // Samples county profiles by state and radon zone.
  function sampleParallelProfiles(data, limit) {
    if (limit <= 0) return [];
    if (data.length <= limit) return data;
    var groups = {};
    data.forEach(function (d) {
      var key = d.state + ":" + d.epa_radon_zone;
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    });
    var strata = Object.keys(groups).sort().map(function (key) {
      var rows = groups[key].slice().sort(function (a, b) {
        return profileSampleHash(a) - profileSampleHash(b) || a.fips.localeCompare(b.fips);
      });
      return {
        key: key,
        rows: rows,
        count: 1
      };
    });
    // Spreads limited sample slots across groups.
    if (strata.length > limit) {
      var chosen = [];
      for (var j = 0; j < limit; j++) chosen.push(strata[Math.floor((j + .5) * strata.length / limit)]);
      strata = chosen;
    }
    var remaining = Math.min(limit, data.length) - strata.length;
    while (remaining > 0) {
      var capacityTotal = d3.sum(strata, function (s) {
        return s.rows.length - s.count;
      });
      if (!capacityTotal) break;
      var slots = remaining,
        assigned = 0,
        fractions = [];
      strata.forEach(function (s) {
        var capacity = s.rows.length - s.count,
          quota = slots * capacity / capacityTotal;
        var extra = Math.min(capacity, Math.floor(quota));
        s.count += extra;
        assigned += extra;
        fractions.push({
          stratum: s,
          fraction: quota - Math.floor(quota)
        });
      });
      remaining -= assigned;
      fractions.sort(function (a, b) {
        return b.fraction - a.fraction || a.stratum.key.localeCompare(b.stratum.key);
      });
      var distributed = 0;
      for (var i = 0; remaining > 0 && i < fractions.length; i++) {
        var stratum = fractions[i].stratum;
        if (stratum.count < stratum.rows.length) {
          stratum.count++;
          remaining--;
          distributed++;
        }
      }
      if (!assigned && !distributed) break;
    }
    var sample = [];
    strata.forEach(function (s) {
      for (var i = 0; i < s.count; i++) {
        sample.push(s.rows[Math.floor((i + .5) * s.rows.length / s.count)]);
      }
    });
    return sample;
  }
  // Draws complete health profiles and supports axis reordering.
  function drawParallel() {
    // Other charts replace the shared county selection when they brush.
    if (parallelSelection !== brushedFips) {
      axisRanges = {};
      parallelSelection = null;
    }
    $("clear-ranges").hidden = !Object.keys(axisRanges).length;
    d3.select("#parallel-chart").selectAll("path, .parallel-axis").interrupt();
    var p = panelSvg("parallel-chart"),
      svg = p.svg,
      w = p.w,
      h = p.h,
      m = {
        t: 27,
        r: 43,
        b: 12,
        l: 43
      },
      iw = w - m.l - m.r,
      ih = h - m.t - m.b;
    var eligibleRows = countyBase().filter(function (d) {
      return selectedZone === "all" || String(+d.epa_radon_zone) === selectedZone;
    });
    var completeProfiles = eligibleRows.filter(function (d) {
      return PROFILE.every(function (k) {
        return metricValue(d, k) !== null;
      });
    });
    var totalProfiles = completeProfiles.length;
    var plots = svg.selectAll("g.parallel-plot").data(totalProfiles ? [null] : []);
    plots.exit().remove();
    if (!totalProfiles) {
      $("profile-key").textContent = "";
      $("bundle-strength").onchange = $("bundle-smooth").onchange = null;
      $("bundle-strength").oninput = $("bundle-smooth").oninput = function () {
        this.nextElementSibling.value = this.value + "%";
      };
      chartMessage(svg, "No complete profiles", w, h);
      $("parallel-subtitle").textContent = "No complete five-variable profiles in this selection";
      $("parallel-subtitle").title = $("parallel-subtitle").textContent;
      return;
    }
    chartMessage(svg, null, w, h);
    var focused = brushedFips ? completeProfiles.filter(function (d) {
      return brushedFips[d.fips];
    }) : [];
    var others = brushedFips ? completeProfiles.filter(function (d) {
      return !brushedFips[d.fips];
    }) : completeProfiles;
    // Includes every complete selected profile and samples the remaining counties.
    var background = sampleParallelProfiles(others, Math.max(0, 260 - focused.length));
    var emphasizedLimit = Math.min(60, focused.length);
    var emphasized = brushedFips ? sampleParallelProfiles(focused, emphasizedLimit) : [];
    // Uses all eligible profiles to keep axis scales stable during brushing.
    var dims = parallelOrder.slice(),
      x = d3.scale.ordinal().domain(dims).rangePoints([0, iw]),
      ys = {},
      positions = {},
      axisGroups = {};
    dims.forEach(function (k) {
      var ex = d3.extent(completeProfiles, function (d) {
        return +d[k];
      });
      if (ex[0] === ex[1]) ex[1] = ex[0] + 1;
      ys[k] = d3.scale.linear().domain(ex).range([ih, 0]);
      positions[k] = x(k);
    });
    var line = d3.svg.line().defined(function (pt) {
      return pt[1] !== null;
    }).x(function (pt) {
      return pt[0];
    }).y(function (pt) {
      return pt[1];
    });
    plots.enter().append("g").attr("class", "parallel-plot");
    var g = svg.select("g.parallel-plot").attr("transform", "translate(" + m.l + "," + m.t + ")");
    var layerNames = ["background", "focused-context", "focused-emphasis"];
    var layers = g.selectAll("g.parallel-layer").data(layerNames, function (name) {
      return name;
    });
    layers.enter().append("g").attr("class", function (name) {
      return "parallel-layer parallel-layer-" + name;
    });
    layers.exit().remove();
    var grouping = $("profile-group").value;
    function group(d) {
      return grouping === "zone" ? +d.epa_radon_zone - 1 : groupIndex(d, grouping);
    }
    function color(i) {
      return grouping === "zone" ? clusterColor(+i + 1) : groupColors[i];
    }
    var names = grouping === "zone" ? ["Zone 1", "Zone 2", "Zone 3"] : bands[grouping];
    var groups = d3.nest().key(group).sortKeys(d3.ascending).entries(completeProfiles);
    groups.forEach(function (bucket) {
      bucket.mean = {};
      dims.forEach(function (k) {
        bucket.mean[k] = ys[k](d3.mean(bucket.values, function (d) { return d[k]; }));
      });
    });
    // Spaces nearby bundle centers in order and keeps them within the plot.
    // Recalculates centers for adjacent axes after reordering.
    var centers = {};
    function spaceBundles() {
      groups.forEach(function (bucket) { centers[bucket.key] = []; });
      var gap = Math.min(42, ih * .21);
      for (var i = 1; i < dims.length; i++) {
        var targets = groups.map(function (bucket) {
          return { key: bucket.key, y: (bucket.mean[dims[i-1]] + bucket.mean[dims[i]]) / 2 };
        }).sort(function (a, b) { return a.y - b.y; });
        // Separates overlapping groups and preserves distant groups.
        for (var pass = 0; pass < targets.length; pass++) {
          for (var j = 1; j < targets.length; j++) {
            var above = targets[j - 1], below = targets[j];
            if (below.y - above.y >= gap) continue;
            above.y = Math.max(0, Math.min(ih - gap, (above.y + below.y - gap) / 2));
            below.y = above.y + gap;
          }
        }
        targets.forEach(function (t) { centers[t.key][i] = t.y; });
      }
    }
    spaceBundles();
    var strength = +$("bundle-strength").value / 100;
    var smooth = +$("bundle-smooth").value / 100;
    function profileLine(d) {
      var points = dims.map(function (k) { return [positions[k], ys[k](+d[k])]; });
      if (!strength && !smooth) return line(points);
      var center = centers[group(d)], path = "M" + points[0];
      for (var i = 1; i < points.length; i++) {
        var a = points[i - 1], b = points[i], dx = b[0] - a[0];
        var mid = (a[0] + b[0]) / 2;
        var y = strength * center[i] + (1 - strength) * (a[1] + b[1]) / 2;
        var handle = dx * .25 * smooth;
        path += "C" + [a[0] + handle, a[1], mid - handle, y, mid, y]
          + "S" + [b[0] - handle, b[1], b[0], b[1]];
      }
      return path;
    }
    function highlight(key) {
      if (g.attr("data-focus") === key) return;
      g.attr("data-focus", key);

      buttons.classed("highlighted", function (bucket) { return bucket.key === key; });
    }
    g.attr("data-focus", null);
    var buttons = d3.select("#profile-key").selectAll("button").data(groups);
    buttons.exit().remove();
    buttons.enter().append("button");
    buttons.classed("highlighted", false)
      .style("border-color", function (bucket) { return color(bucket.key); })
      .text(function (bucket) { return names[bucket.key] || "Unknown"; });
    function focusGroup(bucket) { highlight(bucket.key); }
    function clearGroup() { highlight(null); }
    buttons.on("mouseenter", focusGroup).on("focus", focusGroup)
      .on("mouseleave", clearGroup).on("blur", clearGroup);

    function selectRanges() {
      var keys = Object.keys(axisRanges);
      parallelSelection = keys.length ? {} : null;
      if (keys.length) completeProfiles.forEach(function (d) {
        if (keys.every(function (k) {
          return d[k] >= axisRanges[k][0] && d[k] <= axisRanges[k][1];
        })) parallelSelection[d.fips] = true;
      });
      brushedFips = parallelSelection;
      renderAll();
    }
    function bindLayer(className, data, styleFn) {
      var layer = g.select("g.parallel-layer-" + className);
      var profiles = layer.selectAll("path.profile-" + className).data(data, function (d) {
        return d.fips;
      });
      profiles.exit().remove();
      profiles.enter()
        .append("path")
        .attr("class", "profile-" + className)
        .style("fill", "none")
        .style("opacity", 0);
      // Animates new samples and updates lines immediately during dragging.
      profiles.attr("d", profileLine)
        .attr("data-group", group)
        .style("pointer-events", "none")
        .style("stroke", function (d) { return color(group(d)); })
        .style("opacity", styleFn.opacity)
        .style("stroke-width", styleFn.width);
      return profiles;
    }
    var backgroundProfiles = bindLayer("background", background, {
      opacity: brushedFips ? 0.08 : 0.34,
      width: brushedFips ? 0.75 : 0.9
    });
    var focusedContextProfiles = bindLayer("focused-context", focused, {
      opacity: focused.length > 700 ? 0.05 : focused.length > 260 ? 0.08 : 0.12,
      width: focused.length > 700 ? 0.45 : 0.55
    });
    var focusedEmphasisProfiles = bindLayer("focused-emphasis", emphasized, {
      opacity: 0.88,
      width: 1.6
    });
    var profileLayers = [backgroundProfiles, focusedContextProfiles, focusedEmphasisProfiles];
    function adjustBundles() {
      this.nextElementSibling.value = this.value + "%";
      strength = +$("bundle-strength").value / 100;
      smooth = +$("bundle-smooth").value / 100;
      profileLayers.forEach(function (sel) { sel.interrupt().attr("d", profileLine); });
    }
    ["bundle-strength", "bundle-smooth"].forEach(function (id) {
      $(id).oninput = $(id).onchange = adjustBundles;
    });
    var axes = g.selectAll("g.parallel-axis").data(dims, function (k) {
      return k;
    });
    axes.exit().remove();
    axes.enter().append("g").attr("class", "axis parallel-axis");
    axes = g.selectAll("g.parallel-axis");
    dims.forEach(function (k) {
      var axis = d3.svg.axis().scale(ys[k]).orient("left").ticks(3),
        ag = axes.filter(function (dim) {
          return dim === k;
        }).call(axis);
      axisGroups[k] = ag;
      ag.attr("transform", "translate(" + positions[k] + ",0)");
      var range = d3.svg.brush().y(ys[k]).on("brushend", function () {
        if (range.empty()) delete axisRanges[k];
        else axisRanges[k] = range.extent();
        selectRanges();
      });
      if (axisRanges[k]) range.extent(axisRanges[k]);
      var strip = ag.selectAll("g.axis-range").data([k]);
      strip.enter().append("g").attr("class", "brush axis-range");
      strip.call(range).selectAll("rect").attr("x", -9).attr("width", 18);
      var labels = ag.selectAll("text.parallel-label").data([k]);
      labels.enter()
        .append("text")
        .attr("class", "parallel-label")
        .attr("y", -13)
        .attr("text-anchor", "middle")
        .style("cursor", "ew-resize");
      var shortNames = ["Smok.", "Asth.", "COPD", "Incid.", "Deaths"];
      var label = ag.select("text.parallel-label")
        .text(w < 290 ? PROFILE_SHORT_LABELS[PROFILE.indexOf(k)] : w < 460 ? shortNames[PROFILE.indexOf(k)] : ["Smoking", "Asthma", "COPD", "Incidence", "Deaths"][PROFILE.indexOf(k)]);
      var labelTitle = label.selectAll("title").data([k]);
      labelTitle.enter().append("title");
      label.select("title").text(METRICS[k].label);
      var draggedX = x(k),
        dragOffset = 0;
      label.call(d3.behavior.drag().on("dragstart", function () {
        profileLayers.forEach(function (sel) {
          sel.interrupt();
        });
        axes.interrupt();
        draggedX = positions[k];
        dragOffset = d3.mouse(g.node())[0] - positions[k];
      }).on("drag", function () {
        draggedX = Math.max(0, Math.min(iw, d3.mouse(g.node())[0] - dragOffset));
        positions[k] = draggedX;
        ag.attr("transform", "translate(" + draggedX + ",0)");
        profileLayers.forEach(function (sel) {
          sel.attr("d", profileLine);
        });
      }).on("dragend", function () {
        dims.sort(function (a, b) {
          return positions[a] - positions[b];
        });
        parallelOrder = dims.slice();
        spaceBundles();
        dims.forEach(function (dim, i) {
          positions[dim] = iw * i / (dims.length - 1);
        });
        // Moves the axes and lines into their new positions together.
        function settle(selection) {
          if (!motionAllowed()) return selection;
          return selection.transition().duration(240).ease("cubic-out");
        }
        dims.forEach(function (dim) {
          settle(axisGroups[dim]).attr("transform", "translate(" + positions[dim] + ",0)");
        });
        profileLayers.forEach(function (sel) {
          settle(sel).attr("d", profileLine);
        });
      }));
    });
    var sampleLabel;
    if (brushedFips) {
      sampleLabel = focused.length.toLocaleString() + " brushed · all included";
      if (emphasized.length) sampleLabel += " · " + emphasized.length.toLocaleString() + " representative emphasized";
    } else {
      sampleLabel = totalProfiles > background.length ? background.length.toLocaleString() + " of " + totalProfiles.toLocaleString() + " complete profiles, stratified by state/zone" : totalProfiles.toLocaleString() + " complete profiles";
    }
    $("parallel-subtitle").textContent = sampleLabel;
    $("parallel-subtitle").title = $("parallel-subtitle").textContent;
  }
  // Computes eigenvalues and eigenvectors with the Jacobi method.
  function jacobi(matrix) {
    var n = matrix.length,
      a = matrix.map(function (r) {
        return r.slice();
      }),
      v = [];
    for (var i = 0; i < n; i++) {
      v[i] = [];
      for (var j = 0; j < n; j++) v[i][j] = i === j ? 1 : 0;
    }
    // Rotates the largest off-diagonal entry toward zero on each pass.
    for (var iter = 0; iter < 100 * n * n; iter++) {
      var p = 0,
        q = 1,
        max = 0;
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (Math.abs(a[i][j]) > max) {
        max = Math.abs(a[i][j]);
        p = i;
        q = j;
      }
      if (max < 1e-10) break;
      var phi = .5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]),
        c = Math.cos(phi),
        s = Math.sin(phi),
        app = c * c * a[p][p] - 2 * s * c * a[p][q] + s * s * a[q][q],
        aqq = s * s * a[p][p] + 2 * s * c * a[p][q] + c * c * a[q][q];
      for (i = 0; i < n; i++) {
        if (i !== p && i !== q) {
          var aip = a[i][p],
            aiq = a[i][q];
          a[i][p] = a[p][i] = c * aip - s * aiq;
          a[i][q] = a[q][i] = s * aip + c * aiq;
        }
        var vip = v[i][p],
          viq = v[i][q];
        v[i][p] = c * vip - s * viq;
        v[i][q] = s * vip + c * viq;
      }
      a[p][p] = app;
      a[q][q] = aqq;
      a[p][q] = a[q][p] = 0;
    }
    var eig = [];
    for (i = 0; i < n; i++) eig.push({
      value: a[i][i],
      vector: v.map(function (r) {
        return r[i];
      })
    });
    eig.sort(function (x, y) {
      return y.value - x.value;
    });
    return eig;
  }
  // Standardizes complete profiles, computes covariance and projects onto PC1 and PC2.
  function computePCA(data) {
    var complete = data.filter(function (d) {
      return PROFILE.every(function (k) {
        return metricValue(d, k) !== null;
      });
    });
    if (complete.length < 3) return {
      points: [],
      variance: []
    };
    var means = PROFILE.map(function (k) {
      return d3.mean(complete, function (d) {
        return +d[k];
      });
    });
    var sds = PROFILE.map(function (k, i) {
      if (complete.every(function (d) { return d[k] === complete[0][k]; })) return 0;
      return Math.sqrt(d3.mean(complete, function (d) {
        return Math.pow(+d[k] - means[i], 2);
      }));
    });
    // Centers each variable and divides by its standard deviation.
    var z = complete.map(function (d) {
      return PROFILE.map(function (k, i) {
        return sds[i] ? (+d[k] - means[i]) / sds[i] : 0;
      });
    });
    var n = PROFILE.length,
      cov = [];
    for (var i = 0; i < n; i++) {
      cov[i] = [];
      for (var j = 0; j < n; j++) {
        var sum = 0;
        z.forEach(function (r) {
          sum += r[i] * r[j];
        });
        cov[i][j] = sum / (z.length - 1);
      }
    }
    // The eigenvectors give the two directions with the most variation.
    var eig = jacobi(cov),
      total = d3.sum(eig, function (e) {
        return Math.max(0, e.value);
      }) || 1;
    var points = z.map(function (r, idx) {
      return {
        source: complete[idx],
        fips: complete[idx].fips,
        county: complete[idx].county,
        state: complete[idx].state,
        zone: complete[idx].epa_radon_zone,
        pc1: d3.sum(r.map(function (v, i) {
          return v * eig[0].vector[i];
        })),
        pc2: d3.sum(r.map(function (v, i) {
          return v * eig[1].vector[i];
        }))
      };
    });
    return {
      points: points,
      variance: eig.map(function (e) {
        return e.value / total;
      })
    };
  }
  // Draws the PCA projection and adds a rectangular brush.
  function drawPCA() {
    var p = panelSvg("pca-chart"),
      svg = p.svg,
      w = p.w,
      h = p.h,
      m = {
        t: 12,
        r: 12,
        b: 40,
        l: 38
      },
      iw = w - m.l - m.r,
      ih = h - m.t - m.b;
    var context = pointCanvas("pca-chart", w, h);
    // Zone and brush changes only highlight points within the current fit.
    var cacheKey = JSON.stringify([selectedStates, $("setting").value, $("income").value, $("poverty").value]);
    if (cacheKey !== pcaCacheStateKey) {
      pcaResultCache = computePCA(countyBase());
      pcaCacheStateKey = cacheKey;
    }
    var result = pcaResultCache,
      data = result.points;
    var plots = svg.selectAll("g.pca-plot").data(data.length ? [null] : []);
    plots.exit().remove();
    if (!data.length) {
      svg.selectAll(".pca-y-label").remove();
      context.canvas.points = {};
      chartMessage(svg, "Need 3 complete profiles", w, h);
      $("pca-subtitle").textContent = "Need 3 complete profiles";
      return;
    }
    chartMessage(svg, null, w, h);
    plots.enter().append("g").attr("class", "pca-plot");
    var g = svg.select("g.pca-plot").attr("transform", "translate(" + m.l + "," + m.t + ")");
    var x = d3.scale.linear().domain(d3.extent(data, function (d) {
        return d.pc1;
      })).nice().range([0, iw]),
      y = d3.scale.linear().domain(d3.extent(data, function (d) {
        return d.pc2;
      })).nice().range([ih, 0]);
    var xAxis = g.selectAll("g.pca-x-axis").data([null]);
    xAxis.enter().append("g").attr("class", "axis pca-x-axis");
    g.select("g.pca-x-axis")
      .attr("transform", "translate(0," + ih + ")")
      .call(d3.svg.axis().scale(x)
      .orient("bottom")
      .ticks(4));
    var yAxis = g.selectAll("g.pca-y-axis").data([null]);
    yAxis.enter().append("g").attr("class", "axis pca-y-axis");
    g.select("g.pca-y-axis").call(d3.svg.axis().scale(y).orient("left").ticks(4));
    var xLabel = g.selectAll("text.pca-x-label").data([null]);
    xLabel.enter()
      .append("text")
      .attr("class", "axis-label pca-x-label")
      .attr("text-anchor", "middle")
      .text("Principal Component 1 (PC1)");
    g.select("text.pca-x-label").attr("x", iw / 2).attr("y", ih + 30);
    var yLabel = svg.selectAll("text.pca-y-label").data([null]);
    yLabel.enter()
      .append("text")
      .attr("class", "axis-label pca-y-label")
      .attr("text-anchor", "middle")
      .text("Principal Component 2 (PC2)");
    svg.select("text.pca-y-label").text(ih < 155 ? "PC2" : "Principal Component 2 (PC2)").attr("transform", "translate(12," + (m.t + ih / 2) + ") rotate(-90)");
    drawPointCloud(context, data, m.l, m.t, function (d) {
      return x(d.pc1);
    }, function (d) {
      return y(d.pc2);
    }, function (d) {
      return brushedFips && brushedFips[d.fips] ? 4 : 2.5;
    }, function (d) {
      return clusterColor(+d.zone);
    }, function (d) {
      if (selectedZone !== "all" && String(+d.zone) !== selectedZone) return 0.07;
      return brushedFips ? brushedFips[d.fips] ? 1 : 0.14 : 0.75;
    });
    var brush = d3.svg.brush().x(x).y(y).on("brushend", function () {
      var e = brush.extent();
      if (brush.empty()) brushedFips = null;else {
        brushedFips = {};
        data.forEach(function (d) {
          if ((selectedZone === "all" || String(+d.zone) === selectedZone) && d.pc1 >= e[0][0] && d.pc1 <= e[1][0] && d.pc2 >= e[0][1] && d.pc2 <= e[1][1]) brushedFips[d.fips] = true;
        });
      }
      renderAll();
    });
    g.selectAll("g.pca-brush").remove();
    var brushLayer = g.selectAll("g.pca-brush").data([null]);
    brushLayer.enter().append("g").attr("class", "brush pca-brush");
    brushLayer = g.select("g.pca-brush").call(brush);
    var hoverIndex = buildPointIndex(data, function (d) {
      return x(d.pc1);
    }, function (d) {
      return y(d.pc2);
    });
    addNearestTip(brushLayer, g, hoverIndex, pcaTooltip);
    $("pca-subtitle").textContent = data.length.toLocaleString() + " profiles · PC1 " + (result.variance[0] * 100).toFixed(1) + "% · PC2 " + (result.variance[1] * 100).toFixed(1) + "%";
  }
  // Filters the table and export together without changing chart filters.
  function matchingRows() {
    var search = $("query").value.toLowerCase().trim();
    return activeRows().filter(function (d) {
      var name = [d.county, d.state, d.state_name, d.fips].join(" ").toLowerCase();
      return name.includes(search);
    });
  }
  function showTable() {
    var data = matchingRows();
    $("matches").textContent = data.length.toLocaleString() + " counties";
    $("download").disabled = data.length === 0;
    $("columns").textContent = "";
    var labels = ["County", "FIPS", "Zone", "Type", "RUCC", "Income", "Poverty", "Smoking", "Asthma", "COPD", "Incidence", "Death rate"];
    labels.forEach(function (name) {
      var cell = document.createElement("th");
      cell.textContent = name;
      $("columns").append(cell);
    });
    var body = $("county-rows");
    body.textContent = "";
    var fragment = document.createDocumentFragment();
    data.forEach(function (d) {
      var tr = document.createElement("tr");
      var values = [d.county + ", " + d.state, d.fips, d.epa_radon_zone, bands.setting[groupIndex(d, "setting")], d.rucc_2023];
      ["median_income", "poverty_pct"].concat(PROFILE).forEach(function (key) {
        values.push(d[key] === null ? "—" : formatValue(d[key], key));
      });
      values.forEach(function (value) {
        var cell = document.createElement("td");
        cell.textContent = value;
        tr.append(cell);
      });
      fragment.append(tr);
    });
    body.append(fragment);
    body.parentElement.parentElement.scrollTop = 0;
  }
  function downloadRows() {
    var data = matchingRows();
    if (!data.length) return;
    var keys = Object.keys(data[0]);
    var csv = [keys];
    data.forEach(function (d) {
      csv.push(keys.map(function (key) {
        if (d[key] === null) return "";
        return d[key];
      }));
    });
    var file = new Blob([d3.csv.formatRows(csv)], {
      type: "text/csv;charset=utf-8"
    });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "selected-counties.csv";
    link.click();
    setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1000);
  }

  // Every filter change redraws all linked views from the same county IDs.
  function renderAll() {
    hideTip();
    setStatus();
    drawMap();
    drawBar();
    drawScatter();
    drawCorrelation();
    drawParallel();
    drawPCA();

  }

  // The local bundle allows the dashboard to open without a server or network.
  if (!window.explorerData) {
    $("load-error").textContent = "Cannot find data/dashboard-data.js. Extract the entire ZIP before opening index.html.";
    $("load-error").hidden = false;
    return;
  }
  rows = window.explorerData.counties;
  rows.forEach(function (d) {
    var fields = metrics.concat(["population", zoneKey, "rucc_2023", "lung_cancer_death_count"]);
    fields.forEach(function (key) {
      d[key] = number(d[key]);
    });
  });
  stateFeatures = topologyToFeatures(window.explorerData.map).filter(function (f) {
    return stateNames[("0" + f.id).slice(-2)];
  });
  setupControls();
  renderAll();
  // Checks for changes in chart height when subtitles or legends wrap.
  // Redraws only charts whose dimensions change.
  var redraw = {
    "map-chart": drawMap,
    "bar-chart": drawBar,
    "scatter-chart": drawScatter,
    "corr-chart": drawCorrelation,
    "parallel-chart": drawParallel,
    "pca-chart": drawPCA
  };
  function fitCharts() {
    Object.keys(redraw).forEach(function (id) {
      var chart = $(id);
      var svg = chart.querySelector("svg");
      if (chart.clientWidth < 180 || chart.clientHeight < 105) return;
      if (chart.clientWidth !== Number(svg.getAttribute("width")) ||
          chart.clientHeight !== Number(svg.getAttribute("height"))) {
        redraw[id]();
      }
    });
  }
  fitCharts();
  if (window.ResizeObserver) {
    var observer = new ResizeObserver(function () {
      window.requestAnimationFrame(fitCharts);
    });
    document.querySelectorAll(".chart").forEach(function (chart) {
      observer.observe(chart);
    });
  }
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(fitCharts, 120);
  });
})();
