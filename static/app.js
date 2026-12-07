/**
 * Nexstock - Frontend Single Page Application
 * Retail Product Demand Estimation & Stockout Risk Analysis
 */

// Global Application State
const state = {
  master: [],
  kpis: {},
  overview: {},
  settings: {},
  purchaseOrders: [],
  trash: [],

  // Filters & Controls
  selectedRegion: "All",
  selectedDemand: "All",
  selectedRisk: "All",
  searchQuery: "",
  sortBy: "demand",
  demandDays: null,
  productDemandDays: {},
  currentPage: 1,
  pageSize: 25,

  // Selected Item for Drawer
  activeItem: null,

  // Chart instances
  charts: {
    weeklyTrend: null,
    demandDonut: null,
    miniTrend: null,
  },
};

// =============================================================================
// DOM ELEMENTS
// =============================================================================
const dom = {
  statusIndicator: document.getElementById("statusIndicator"),
  statusLabel: document.getElementById("statusLabel"),
  themeToggle: document.getElementById("themeToggle"),
  navTabs: document.querySelectorAll(".nav-tab"),
  tabContents: document.querySelectorAll(".tab-content"),
  regionPills: document.getElementById("regionPills"),

  // Dashboard
  kpiTotalProducts: document.getElementById("kpiTotalProducts"),
  kpiTotalProductsNote: document.getElementById("kpiTotalProductsNote"),
  kpiHighDemand: document.getElementById("kpiHighDemand"),
  kpiUrgentRisks: document.getElementById("kpiUrgentRisks"),
  kpiDiscountCount: document.getElementById("kpiDiscountCount"),
  kpiExpiryWarnings: document.getElementById("kpiExpiryWarnings"),
  kpiFinInventoryValue: document.getElementById("kpiFinInventoryValue"),
  kpiFinInventoryNote: document.getElementById("kpiFinInventoryNote"),
  kpiFinWeeklyRevenue: document.getElementById("kpiFinWeeklyRevenue"),
  kpiFinWeeklyRevenueNote: document.getElementById("kpiFinWeeklyRevenueNote"),
  kpiFinRevenueRisk: document.getElementById("kpiFinRevenueRisk"),
  kpiFinRevenueRiskNote: document.getElementById("kpiFinRevenueRiskNote"),
  kpiFinWastage: document.getElementById("kpiFinWastage"),
  kpiFinWastageNote: document.getElementById("kpiFinWastageNote"),
  kpiFinMarginSaved: document.getElementById("kpiFinMarginSaved"),
  kpiFinMarginSavedNote: document.getElementById("kpiFinMarginSavedNote"),
  demandPills: document.getElementById("demandPills"),
  demandHorizonDays: document.getElementById("demandHorizonDays"),
  thExpectedDemandLabel: document.getElementById("thExpectedDemandLabel"),
  thExpectedDemandTip: document.getElementById("thExpectedDemandTip"),
  dashboardSearch: document.getElementById("dashboardSearch"),
  filterRisk: document.getElementById("filterRisk"),
  sortDropdown: document.getElementById("sortDropdown"),
  dashboardTableBody: document.getElementById("dashboardTableBody"),
  dashboardPageInfo: document.getElementById("dashboardPageInfo"),
  dashboardPageNum: document.getElementById("dashboardPageNum"),
  btnPrevPage: document.getElementById("btnPrevPage"),
  btnNextPage: document.getElementById("btnNextPage"),

  // Reorders Tab
  safetyLevelControl: document.getElementById("safetyLevelControl"),
  inputDeliveryDays: document.getElementById("inputDeliveryDays"),
  valDeliveryDays: document.getElementById("valDeliveryDays"),
  reorderKpiCount: document.getElementById("reorderKpiCount"),
  reorderKpiUrgent: document.getElementById("reorderKpiUrgent"),
  reorderKpiSoon: document.getElementById("reorderKpiSoon"),
  reorderKpiOk: document.getElementById("reorderKpiOk"),
  reorderKpiUnits: document.getElementById("reorderKpiUnits"),
  reorderKpiValue: document.getElementById("reorderKpiValue"),
  reorderShowingBadge: document.getElementById("reorderShowingBadge"),
  activePoBadge: document.getElementById("activePoBadge"),
  btnDownloadCSV: document.getElementById("btnDownloadCSV"),
  reorderTableBody: document.getElementById("reorderTableBody"),
  tableByDemandClass: document.getElementById("tableByDemandClass").querySelector("tbody"),
  tableByRegion: document.getElementById("tableByRegion").querySelector("tbody"),

  // Discounts Tab
  discountCountBadge: document.getElementById("discountCountBadge"),
  discountTableBody: document.getElementById("discountTableBody"),
  perishableCountBadge: document.getElementById("perishableCountBadge"),
  perishableTableBody: document.getElementById("perishableTableBody"),

  // Side Drawer
  drawer: document.getElementById("productDrawer"),
  drawerBackdrop: document.getElementById("drawerBackdrop"),
  btnDrawerClose: document.getElementById("btnDrawerClose"),
  drawerSourceBadge: document.getElementById("drawerSourceBadge"),
  drawerTitle: document.getElementById("drawerTitle"),
  drawerCode: document.getElementById("drawerCode"),
  drawerAdviceText: document.getElementById("drawerAdviceText"),
  drawerDemandLabel: document.getElementById("drawerDemandLabel"),
  drawerDemandDays: document.getElementById("drawerDemandDays"),
  drawerForecast: document.getElementById("drawerForecast"),
  drawerDemandNote: document.getElementById("drawerDemandNote"),
  drawerCover: document.getElementById("drawerCover"),
  drawerBuffer: document.getElementById("drawerBuffer"),
  drawerReorderPoint: document.getElementById("drawerReorderPoint"),
  drawerRiskBadge: document.getElementById("drawerRiskBadge"),
  drawerSuggestedOrder: document.getElementById("drawerSuggestedOrder"),
  drawerStockInput: document.getElementById("drawerStockInput"),
  drawerLeadInput: document.getElementById("drawerLeadInput"),
  drawerPerishToggle: document.getElementById("drawerPerishToggle"),
  drawerExpiryGroup: document.getElementById("drawerExpiryGroup"),
  drawerShelfDaysInput: document.getElementById("drawerShelfDaysInput"),
  drawerDiscountText: document.getElementById("drawerDiscountText"),
  drawerSaveAlert: document.getElementById("drawerSaveAlert"),
  drawerSaveAlertText: document.getElementById("drawerSaveAlertText"),
  btnDrawerSave: document.getElementById("btnDrawerSave"),
  btnDrawerDelete: document.getElementById("btnDrawerDelete"),
  btnDrawerOpenEditModal: document.getElementById("btnDrawerOpenEditModal"),
  drawerAdviceBox: document.getElementById("drawerAdviceBox"),
  drawerAdviceIcon: document.getElementById("drawerAdviceIcon"),
  drawerAdviceTitle: document.getElementById("drawerAdviceTitle"),
  drawerAdvicePill: document.getElementById("drawerAdvicePill"),
  drawerRiskBox: document.getElementById("drawerRiskBox"),
  drawerRiskDesc: document.getElementById("drawerRiskDesc"),
  drawerRegionCountBadge: document.getElementById("drawerRegionCountBadge"),
  drawerTransferHint: document.getElementById("drawerTransferHint"),
  drawerRegionTableBody: document.getElementById("drawerRegionTableBody"),

  // Edit Modal
  modalEditProduct: document.getElementById("modalEditProduct"),
  formEditProduct: document.getElementById("formEditProduct"),
  editStockCode: document.getElementById("editStockCode"),
  editRegion: document.getElementById("editRegion"),
  editModalCodeBadge: document.getElementById("editModalCodeBadge"),
  editModalRegionBadge: document.getElementById("editModalRegionBadge"),
  editName: document.getElementById("editName"),
  editPrice: document.getElementById("editPrice"),
  editStock: document.getElementById("editStock"),
  editLead: document.getElementById("editLead"),
  editPerishToggle: document.getElementById("editPerishToggle"),
  editShelfGroup: document.getElementById("editShelfGroup"),
  editShelfDays: document.getElementById("editShelfDays"),
  btnModalDeleteProduct: document.getElementById("btnModalDeleteProduct"),
  toastNotification: document.getElementById("toastNotification"),

  // Place PO Modal
  modalPlaceOrder: document.getElementById("modalPlaceOrder"),
  formPlaceOrder: document.getElementById("formPlaceOrder"),
  poOrderCode: document.getElementById("poOrderCode"),
  poOrderRegion: document.getElementById("poOrderRegion"),
  poModalCodeBadge: document.getElementById("poModalCodeBadge"),
  poModalRegionBadge: document.getElementById("poModalRegionBadge"),
  poModalProductName: document.getElementById("poModalProductName"),
  poModalStockNow: document.getElementById("poModalStockNow"),
  poModalReorderLevel: document.getElementById("poModalReorderLevel"),
  poModalSuggested: document.getElementById("poModalSuggested"),
  btnUseSuggestedQty: document.getElementById("btnUseSuggestedQty"),
  poOrderQty: document.getElementById("poOrderQty"),
  poArrivalDays: document.getElementById("poArrivalDays"),
  poEstCostPreview: document.getElementById("poEstCostPreview"),
  poRetailValuePreview: document.getElementById("poRetailValuePreview"),
  btnSubmitPlaceOrder: document.getElementById("btnSubmitPlaceOrder"),

  // Trash Bin
  btnOpenTrashBin: document.getElementById("btnOpenTrashBin"),
  trashCountBadge: document.getElementById("trashCountBadge"),
  modalTrashBin: document.getElementById("modalTrashBin"),
  trashModalCountBadge: document.getElementById("trashModalCountBadge"),
  trashStatCount: document.getElementById("trashStatCount"),
  trashStatInvValue: document.getElementById("trashStatInvValue"),
  trashStatRevImpact: document.getElementById("trashStatRevImpact"),
  btnEmptyTrash: document.getElementById("btnEmptyTrash"),
  trashTableBody: document.getElementById("trashTableBody"),
};

// =============================================================================
// TOAST & STATUS HELPER
// =============================================================================
function showToast(message, isError = false) {
  const t = dom.toastNotification || document.getElementById("toastNotification");
  if (!t) return;
  t.textContent = message;
  t.className = isError ? "toast-notification toast-error" : "toast-notification";
  t.style.display = "flex";
  clearTimeout(t._timer);
  t._timer = setTimeout(() => {
    t.style.display = "none";
  }, 3500);
}

function setUpdating(isUpdating, message = "Updating...") {
  if (isUpdating) {
    dom.statusIndicator.classList.add("updating");
    dom.statusLabel.textContent = message;
  } else {
    dom.statusIndicator.classList.remove("updating");
    dom.statusLabel.textContent = "Ready";
  }
}

function openEditModal(item) {
  if (!item) return;
  state.activeItem = item;
  dom.editStockCode.value = item.stock_code;
  dom.editRegion.value = item.region;
  dom.editModalCodeBadge.textContent = item.stock_code;
  dom.editModalRegionBadge.textContent = item.region;
  dom.editName.value = item.description || "";
  dom.editPrice.value = (item.unit_price !== undefined && item.unit_price !== null) ? Number(item.unit_price).toFixed(2) : "0.00";
  dom.editStock.value = Math.round(item.current_stock || 0);
  dom.editLead.value = item.lead_time_days || 7;
  const isPerish = item.product_type === "Perishable";
  dom.editPerishToggle.checked = isPerish;
  dom.editShelfGroup.style.display = isPerish ? "block" : "none";
  dom.editShelfDays.value = item.days_to_expiry !== null && item.days_to_expiry !== undefined
    ? Math.round(item.days_to_expiry)
    : (item.shelf_life_days ? Math.round(item.shelf_life_days) : 30);
  dom.modalEditProduct.classList.add("open");
  dom.modalEditProduct.setAttribute("aria-hidden", "false");
}

function syncSettingsControls() {
  const s = state.settings || {};
  if (s.service_level !== undefined && dom.safetyLevelControl) {
    dom.safetyLevelControl.querySelectorAll(".seg-btn").forEach((b) => {
      const bVal = parseFloat(b.dataset.val);
      b.classList.toggle("active", Math.abs(bVal - Number(s.service_level)) < 0.001);
    });
  }
  if (s.default_lead_days !== undefined && dom.inputDeliveryDays) {
    const lead = parseInt(s.default_lead_days, 10) || 7;
    dom.inputDeliveryDays.value = lead;
    if (dom.valDeliveryDays) dom.valDeliveryDays.textContent = `${lead} days`;
  }
  if (dom.btnDownloadCSV) {
    const reg = state.selectedRegion || "All";
    dom.btnDownloadCSV.href = reg === "All"
      ? "/api/export/reorders"
      : `/api/export/reorders?region=${encodeURIComponent(reg)}`;
  }
}

// =============================================================================
// API CALLS
// =============================================================================
async function fetchState() {
  setUpdating(true, "Loading...");
  try {
    const res = await fetch("/api/state");
    const data = await res.json();
    if (data.success) {
      state.master = data.master;
      state.kpis = data.kpis;
      state.overview = data.overview;
      state.settings = data.settings;
      state.purchaseOrders = data.purchase_orders || [];
      state.trash = data.trash || [];

      syncSettingsControls();
      renderDashboard();
      renderReordersTab();
      renderDiscountsTab();
      renderExpiryTab();
      renderWeeklyTrendChart();
      renderDemandDonutChart();
      renderTrashBin();
    }
  } catch (err) {
    console.error("Failed to fetch state:", err);
  } finally {
    setUpdating(false);
  }
}

async function fetchProductHistory(stockCode, region) {
  try {
    const url = `/api/history/${encodeURIComponent(stockCode)}?region=${encodeURIComponent(region || "All")}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.success ? data.history : [];
  } catch (err) {
    console.error("Failed to fetch product history:", err);
    return [];
  }
}

// =============================================================================
// FILTER & SORT ENGINE
// =============================================================================
function getFilteredRows() {
  let list = getEvaluatedMaster();

  // 1. Region filter
  if (state.selectedRegion && state.selectedRegion !== "All") {
    list = list.filter((r) => r.region === state.selectedRegion);
  }

  // 2. Demand filter
  if (state.selectedDemand && state.selectedDemand !== "All") {
    list = list.filter((r) => r.demand_class === state.selectedDemand);
  }

  // 3. Stockout Risk filter
  if (state.selectedRisk && state.selectedRisk !== "All") {
    list = list.filter((r) => r.risk_level === state.selectedRisk);
  }

  // 4. Search query
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    list = list.filter(
      (r) =>
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.stock_code && r.stock_code.toLowerCase().includes(q))
    );
  }

  // 5. Sorting
  const sorted = [...list];
  switch (state.sortBy) {
    case "demand":
      const order = { High: 3, Medium: 2, Low: 1 };
      sorted.sort((a, b) => (order[b.demand_class] || 0) - (order[a.demand_class] || 0) || b.forecast_next_week - a.forecast_next_week);
      break;
    case "risk":
      sorted.sort((a, b) => b.risk_score - a.risk_score);
      break;
    case "forecast":
      sorted.sort(
        (a, b) =>
          computeDemandForDays(b.forecast_next_week, getProductDemandDays(b)) -
          computeDemandForDays(a.forecast_next_week, getProductDemandDays(a))
      );
      break;
    case "cover":
      sorted.sort((a, b) => a.days_of_cover - b.days_of_cover);
      break;
    case "discount":
      sorted.sort((a, b) => b.discount_pct - a.discount_pct);
      break;
    default:
      break;
  }

  return sorted;
}

// =============================================================================
function selectProductRow(item, clickedTr) {
  document.querySelectorAll(".data-table tbody tr").forEach((t) => t.classList.remove("row-selected"));
  if (clickedTr) {
    clickedTr.classList.add("row-selected");
  }
  openSideDrawer(item);
}

// =============================================================================
// FINANCIAL EXPOSURE & PURCHASE ORDER HELPERS
// =============================================================================
function formatGBP(amount) {
  const num = Number(amount || 0);
  return `£${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function normalizeDemandDays(val, fallback = 7) {
  const parsed = parseInt(val, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(365, parsed);
}

function computeDemandForDays(weeklyForecast, days = 7) {
  const f = Math.max(0, Number(weeklyForecast || 0));
  const d = normalizeDemandDays(days, 7);
  if (d === 7) return Math.round(f);
  const scaled = (f / 7) * d;
  if (scaled > 0 && scaled < 10) return Number(scaled.toFixed(1));
  return Math.round(scaled);
}

function formatDemandHeaderLabel(days = 7) {
  const d = normalizeDemandDays(days, 7);
  if (d === 7) return "Expected sales next week";
  if (d === 1) return "Expected sales (1 day)";
  return `Expected sales (${d} days)`;
}

function getGlobalDemandDays() {
  return state.demandDays !== null && state.demandDays !== undefined
    ? normalizeDemandDays(state.demandDays, 7)
    : 7;
}

function getProductKey(item) {
  if (!item) return "";
  return `${item.stock_code}__${item.region}`;
}

function findRawItem(item) {
  if (!item || !Array.isArray(state.master)) return item;
  return (
    state.master.find(
      (r) => String(r.stock_code) === String(item.stock_code) && String(r.region) === String(item.region)
    ) || item
  );
}

function loadProductDemandDaysMap() {
  try {
    if (typeof localStorage === "undefined") return {};
    const raw = localStorage.getItem("nexstock-product-demand-days");
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveProductDemandDaysMap() {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem("nexstock-product-demand-days", JSON.stringify(state.productDemandDays || {}));
  } catch (_) {}
}

function getProductDemandDays(item) {
  const globalDays = getGlobalDemandDays();
  if (!item) return globalDays;
  const custom = state.productDemandDays && state.productDemandDays[getProductKey(item)];
  return custom ? normalizeDemandDays(custom, globalDays) : globalDays;
}

function setProductDemandDays(item, days) {
  const globalDays = getGlobalDemandDays();
  if (!item) return globalDays;
  const key = getProductKey(item);
  const normalized = normalizeDemandDays(days, globalDays);
  if (!state.productDemandDays) state.productDemandDays = {};
  if (normalized === globalDays) {
    delete state.productDemandDays[key];
  } else {
    state.productDemandDays[key] = normalized;
  }
  saveProductDemandDaysMap();
  return normalized;
}

function evaluateItemForDemandDays(rawItem, daysOverride = null) {
  if (!rawItem) return rawItem;
  const days = daysOverride !== null ? normalizeDemandDays(daysOverride, 7) : getProductDemandDays(rawItem);
  if (days === 7) {
    return rawItem;
  }

  // Demand days scales the expected-sales preview only; buffer stock, reorder level,
  // stockout risk, and suggested order remain anchored to supplier delivery lead time.
  return {
    ...rawItem,
    demand_days: days,
  };
}

function getEvaluatedMaster() {
  const list = state.master || [];
  if (getGlobalDemandDays() === 7 && (!state.productDemandDays || Object.keys(state.productDemandDays).length === 0)) {
    return list;
  }
  return list.map((r) => evaluateItemForDemandDays(r));
}

function computeOverviewFromRows(rows) {
  const demandLevels = ["High", "Medium", "Low"];
  const byDemandClass = demandLevels.map((lvl) => {
    const sub = rows.filter((r) => r.demand_class === lvl);
    return {
      "Demand Level": lvl,
      High: sub.filter((r) => r.risk_level === "High").length,
      Medium: sub.filter((r) => r.risk_level === "Medium").length,
      Low: sub.filter((r) => r.risk_level === "Low").length,
    };
  });

  const regionMap = new Map();
  rows.forEach((r) => {
    const reg = r.region || "Unknown";
    if (!regionMap.has(reg)) {
      regionMap.set(reg, {
        Region: reg,
        Products: 0,
        "Urgent Items": 0,
        "Reorders Needed": 0,
        "Units to Order": 0,
        "Order Value (£)": 0,
      });
    }
    const entry = regionMap.get(reg);
    entry.Products += 1;
    if (r.risk_level === "High") entry["Urgent Items"] += 1;
    if ((r.recommended_order_qty || 0) > 0) {
      entry["Reorders Needed"] += 1;
      entry["Units to Order"] += Math.round(r.recommended_order_qty || 0);
      entry["Order Value (£)"] += Number(r.order_value_gbp || 0);
    }
  });

  const byRegion = Array.from(regionMap.values()).map((entry) => ({
    ...entry,
    "Order Value (£)": Math.round(entry["Order Value (£)"] * 100) / 100,
  }));

  return { by_demand_class: byDemandClass, by_region: byRegion };
}

function computeFinancialExposure(rows) {
  const costRatio = Number((state.settings && state.settings.cost_ratio) || 0.60);
  let totalInventoryValue = 0;
  let projectedWeeklyRevenue = 0;
  let totalUnitsOnHand = 0;
  let revenueAtRisk = 0;
  let highRiskCount = 0;
  let atRiskWastage = 0;
  let wastageUnitsTotal = 0;
  let projectedMarginSaved = 0;
  let markdownCount = 0;

  rows.forEach((r) => {
    const stock = Math.max(0, Number(r.current_stock || 0));
    const price = Math.max(0, Number(r.unit_price || 0));
    const forecast = Math.max(0, Number(r.forecast_next_week || 0));
    const ltd = Math.max(0, Number(r.lead_time_demand || 0));
    const wastageUnits = Math.max(0, Number(r.wastage_units || 0));
    const wastageVal = Math.max(0, Number(r.wastage_value || 0));

    totalUnitsOnHand += stock;
    totalInventoryValue += stock * price;
    projectedWeeklyRevenue += forecast * price;

    if (r.risk_level === "High") {
      highRiskCount += 1;
      revenueAtRisk += Math.max(0, ltd - stock) * price;
    }

    if (wastageVal > 0 || wastageUnits > 0) {
      wastageUnitsTotal += wastageUnits;
      atRiskWastage += wastageVal;
    }

    if (Number(r.discount_pct || 0) > 0 && r.expiry_status !== "Expired") {
      markdownCount += 1;
      const discPrice = Math.max(0, Number(r.discounted_price || 0));
      const daysExp = Number(r.days_to_expiry || 0);
      const forecast = Math.max(0, Number(r.forecast_next_week || 0));
      const newDem = Math.max(0, Number(r.new_weekly_demand_est || 0));

      let salvageValue = 0;
      if (wastageUnits > 0 && daysExp > 0) {
        const extraWeekly = Math.max(0, newDem - forecast);
        const salvagedUnits = Math.min(wastageUnits, extraWeekly * (daysExp / 7.0));
        salvageValue = salvagedUnits * discPrice;
      }

      const sellableStock = Math.max(0, stock - wastageUnits);
      const unitMarginAfter = Math.max(0, discPrice - price * costRatio);
      projectedMarginSaved += salvageValue + sellableStock * unitMarginAfter;
    }
  });

  return {
    totalInventoryValue,
    projectedWeeklyRevenue,
    totalUnitsOnHand,
    revenueAtRisk,
    highRiskCount,
    atRiskWastage,
    wastageUnitsTotal,
    projectedMarginSaved,
    markdownCount,
  };
}

// =============================================================================
// TRASH BIN RENDERING & ACTIONS
// =============================================================================
function renderTrashBin() {
  const items = state.trash || [];
  const count = items.length;
  const totalInvRemoved = items.reduce((s, x) => s + Number(x.inventory_value_gbp || 0), 0);
  const totalRevRemoved = items.reduce((s, x) => s + Number(x.weekly_revenue_gbp || 0), 0);

  if (dom.trashCountBadge) {
    dom.trashCountBadge.textContent = count;
  }
  if (dom.btnOpenTrashBin) {
    dom.btnOpenTrashBin.classList.toggle("has-items", count > 0);
  }
  if (dom.trashModalCountBadge) {
    dom.trashModalCountBadge.textContent = `${count} Item${count === 1 ? "" : "s"}`;
  }
  if (dom.trashStatCount) dom.trashStatCount.textContent = count.toLocaleString();
  if (dom.trashStatInvValue) dom.trashStatInvValue.textContent = formatGBP(totalInvRemoved);
  if (dom.trashStatRevImpact) dom.trashStatRevImpact.textContent = `-${formatGBP(totalRevRemoved)}/wk`;
  if (dom.btnEmptyTrash) dom.btnEmptyTrash.disabled = count === 0;

  if (!dom.trashTableBody) return;
  dom.trashTableBody.innerHTML = "";

  if (count === 0) {
    dom.trashTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">Trash Bin is empty. Deleted products appear here so you can restore them or delete them forever.</td></tr>`;
    return;
  }

  items.forEach((item) => {
    const tr = document.createElement("tr");
    const regList = Array.isArray(item.regions) && item.regions.length > 0 ? item.regions.join(", ") : "N/A";
    const deletedDate = item.deleted_at ? String(item.deleted_at).replace("T", " ").slice(0, 16) : "-";

    tr.innerHTML = `
      <td>
        <div style="font-weight: 600;">${escapeHtml(item.description)}</div>
        <div style="font-size: 0.72rem; color: var(--text-muted);"><code>${escapeHtml(item.stock_code)}</code></div>
      </td>
      <td style="font-size: 0.78rem; max-width: 180px;">${escapeHtml(regList)}</td>
      <td>${Math.round(item.total_stock || 0).toLocaleString()}</td>
      <td>${formatGBP(item.inventory_value_gbp || 0)}</td>
      <td class="text-danger">-${formatGBP(item.weekly_revenue_gbp || 0)}/wk</td>
      <td style="font-size: 0.75rem; color: var(--text-muted);">${escapeHtml(deletedDate)}</td>
      <td>
        <div style="display:flex; gap:0.35rem; align-items:center;">
          <button class="btn btn-sm btn-trash-restore" type="button" title="Restore product as if nothing happened">↩ Restore</button>
          <button class="btn btn-sm btn-danger btn-trash-delete" type="button" title="Permanently delete forever">Delete Forever</button>
        </div>
      </td>
    `;

    const btnRestore = tr.querySelector(".btn-trash-restore");
    if (btnRestore) {
      btnRestore.addEventListener("click", () => restoreTrashedProduct(item.stock_code, item.description, btnRestore));
    }
    const btnPermDel = tr.querySelector(".btn-trash-delete");
    if (btnPermDel) {
      btnPermDel.addEventListener("click", () => permanentDeleteTrashedProduct(item.stock_code, item.description, btnPermDel));
    }
    dom.trashTableBody.appendChild(tr);
  });
}

function openTrashBinModal() {
  if (!dom.modalTrashBin) return;
  renderTrashBin();
  dom.modalTrashBin.classList.add("open");
  dom.modalTrashBin.setAttribute("aria-hidden", "false");
}

async function restoreTrashedProduct(code, desc, btn) {
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Restoring...";
  }
  setUpdating(true, `Restoring ${code}...`);
  try {
    const res = await fetch(`/api/trash/restore/${encodeURIComponent(code)}`, { method: "POST" });
    const data = await parseApiJson(res);
    if (data.success) {
      state.master = data.master;
      state.kpis = data.kpis;
      state.overview = data.overview;
      state.purchaseOrders = data.purchase_orders || [];
      state.trash = data.trash || [];
      renderTrashBin();
      renderDashboard();
      renderReordersTab();
      renderDiscountsTab();
      renderExpiryTab();
      renderWeeklyTrendChart();
      renderDemandDonutChart();
      fetchDatabaseStatus();
      showToast(`✓ Restored ${desc || code} (${code}) — revenue & stock restored!`);
    } else {
      showToast(data.error || "Failed to restore product.", true);
    }
  } catch (err) {
    console.error("Failed to restore product:", err);
    showToast(err.message || "Error restoring product.", true);
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.textContent = "↩ Restore";
    }
    setUpdating(false);
  }
}

async function permanentDeleteTrashedProduct(code, desc, btn) {
  if (!confirm(`Permanently delete '${desc || code}' (${code}) from Trash Bin?\n\nThis removes it completely and it cannot be restored.`)) return;
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Deleting...";
  }
  setUpdating(true, `Permanently deleting ${code}...`);
  try {
    const res = await fetch(`/api/trash/${encodeURIComponent(code)}`, { method: "DELETE" });
    const data = await parseApiJson(res);
    if (data.success) {
      state.trash = data.trash || [];
      renderTrashBin();
      renderDashboard();
      fetchDatabaseStatus();
      showToast(data.message || `Product ${code} permanently deleted.`);
    } else {
      showToast(data.error || "Failed to permanently delete product.", true);
    }
  } catch (err) {
    console.error("Failed to permanently delete product:", err);
    showToast(err.message || "Error permanently deleting product.", true);
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.textContent = "Delete Forever";
    }
    setUpdating(false);
  }
}

async function emptyTrashBin() {
  const count = (state.trash || []).length;
  if (count === 0) return;
  if (!confirm(`Permanently delete all ${count} item(s) in the Trash Bin?\n\nThis cannot be undone.`)) return;
  setUpdating(true, "Emptying Trash Bin...");
  try {
    const res = await fetch("/api/trash/empty", { method: "POST" });
    const data = await parseApiJson(res);
    if (data.success) {
      state.trash = data.trash || [];
      renderTrashBin();
      renderDashboard();
      fetchDatabaseStatus();
      showToast(data.message || "Trash Bin emptied permanently.");
    } else {
      showToast(data.error || "Failed to empty Trash Bin.", true);
    }
  } catch (err) {
    console.error("Failed to empty Trash Bin:", err);
    showToast(err.message || "Error emptying Trash Bin.", true);
  } finally {
    setUpdating(false);
  }
}

function getActivePoMap() {
  const map = new Map();
  (state.purchaseOrders || []).forEach((po) => {
    if (po && po.status === "Ordered") {
      map.set(`${po.stock_code}__${po.region}`, po);
    }
  });
  return map;
}

function formatEtaLabel(etaDateStr) {
  if (!etaDateStr) return "";
  const parts = String(etaDateStr).split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return etaDateStr;
  const eta = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((eta - today) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Due today";
  if (diffDays > 0) return `in ${diffDays}d`;
  return `${Math.abs(diffDays)}d overdue`;
}

async function parseApiJson(res) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    if (res.status === 404) {
      throw new Error("PO endpoint not found (404) — restart python app.py to load updated routes.");
    }
    throw new Error(`Unexpected server response (HTTP ${res.status}).`);
  }
  return res.json();
}

let activePoModalItem = null;

function computeDefaultEtaDate(leadDays) {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, parseInt(leadDays || 7, 10)));
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function updatePoCostPreview() {
  if (!activePoModalItem) return;
  const qty = Math.max(0, parseInt(dom.poOrderQty.value || "0", 10) || 0);
  const price = Math.max(0, Number(activePoModalItem.unit_price || 0));
  const costRatio = Number((state.settings && state.settings.cost_ratio) || 0.60);
  const estCost = qty * price * costRatio;
  const retailVal = qty * price;
  if (dom.poEstCostPreview) dom.poEstCostPreview.textContent = formatGBP(estCost);
  if (dom.poRetailValuePreview) dom.poRetailValuePreview.textContent = formatGBP(retailVal);
}

function openPlaceOrderModal(item) {
  if (!item || !dom.modalPlaceOrder) return;
  activePoModalItem = item;
  const suggested = Math.max(0, Math.round(item.recommended_order_qty || 0));
  const defaultQty = suggested > 0 ? suggested : Math.max(1, Math.round(item.forecast_next_week || 10));
  const leadDays = Math.max(1, parseInt(item.lead_time_days || 7, 10));

  dom.poOrderCode.value = item.stock_code;
  dom.poOrderRegion.value = item.region;
  dom.poModalCodeBadge.textContent = item.stock_code;
  dom.poModalRegionBadge.textContent = item.region;
  dom.poModalProductName.textContent = item.description || item.stock_code;
  dom.poModalStockNow.textContent = `${Math.round(item.current_stock || 0)} units`;
  dom.poModalReorderLevel.textContent = `${Math.round(item.reorder_point || 0)} units`;
  dom.poModalSuggested.textContent = `${suggested} units`;

  if (dom.btnUseSuggestedQty) {
    dom.btnUseSuggestedQty.style.display = suggested > 0 ? "inline" : "none";
  }

  dom.poOrderQty.value = defaultQty;
  if (dom.poArrivalDays) {
    dom.poArrivalDays.value = leadDays;
  }

  updatePoCostPreview();
  dom.modalPlaceOrder.classList.add("open");
  dom.modalPlaceOrder.setAttribute("aria-hidden", "false");
  setTimeout(() => {
    if (dom.poOrderQty) {
      dom.poOrderQty.focus();
      dom.poOrderQty.select();
    }
  }, 50);
}

async function markPurchaseOrderOrdered(item, btn, customQty = null, customArrivalDays = null) {
  if (!item) return false;
  const qty = customQty !== null ? Math.round(Number(customQty)) : Math.round(item.recommended_order_qty);
  if (!Number.isFinite(qty) || qty <= 0) {
    showToast("Please enter at least 1 unit to order.", true);
    return false;
  }

  const arrivalDays = customArrivalDays !== null
    ? Math.round(Number(customArrivalDays))
    : Math.max(1, Math.round(Number(item.lead_time_days || 7)));
  if (!Number.isFinite(arrivalDays) || arrivalDays <= 0) {
    showToast("Please enter at least 1 day until arrival.", true);
    return false;
  }

  const origHtml = btn ? btn.innerHTML : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Ordering...";
  }
  setUpdating(true, "Placing PO...");
  try {
    const payload = {
      stock_code: item.stock_code,
      region: item.region,
      ordered_qty: qty,
      lead_time_days: arrivalDays,
      expected_arrival_date: computeDefaultEtaDate(arrivalDays),
    };

    const res = await fetch("/api/po/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (data.success) {
      state.purchaseOrders = data.purchase_orders || [];
      renderReordersTab();
      renderDashboard();
      showToast(`PO Ordered: ${data.po.ordered_qty} units of ${item.description} (ETA ${data.po.expected_arrival_date})`);
      return true;
    } else {
      showToast(data.error || "Failed to place purchase order.", true);
      return false;
    }
  } catch (err) {
    console.error("Failed to mark PO ordered:", err);
    showToast(err.message || "Error placing purchase order.", true);
    return false;
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
    setUpdating(false);
  }
}

async function markPurchaseOrderReceived(item, btn) {
  if (!item) return;
  const origHtml = btn ? btn.innerHTML : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Receiving...";
  }
  setUpdating(true, "Receiving stock...");
  try {
    const res = await fetch("/api/po/receive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stock_code: item.stock_code,
        region: item.region,
      }),
    });
    const data = await parseApiJson(res);
    if (data.success) {
      state.master = data.master;
      state.kpis = data.kpis;
      state.overview = data.overview;
      state.purchaseOrders = data.purchase_orders || [];

      renderDashboard();
      renderReordersTab();
      renderDiscountsTab();
      renderExpiryTab();
      renderDemandDonutChart();

      if (
        dom.drawer.classList.contains("open") &&
        state.activeItem &&
        state.activeItem.stock_code === item.stock_code &&
        state.activeItem.region === item.region &&
        data.product
      ) {
        openSideDrawer(data.product);
      }

      const rec = data.received;
      showToast(
        `Received +${rec.added_qty} units for ${item.description} — stock updated ${rec.old_stock} → ${rec.new_stock} (${rec.risk_level} risk).`
      );
    } else {
      showToast(data.error || "Failed to receive purchase order.", true);
    }
  } catch (err) {
    console.error("Failed to mark PO received:", err);
    showToast(err.message || "Error receiving purchase order.", true);
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
    setUpdating(false);
  }
}

async function cancelPurchaseOrder(item, btn) {
  if (!item) return;
  const origHtml = btn ? btn.innerHTML : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Cancelling...";
  }
  setUpdating(true, "Cancelling PO...");
  try {
    const res = await fetch("/api/po/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stock_code: item.stock_code,
        region: item.region,
      }),
    });
    const data = await parseApiJson(res);
    if (data.success) {
      state.purchaseOrders = data.purchase_orders || [];
      renderReordersTab();
      renderDashboard();
      showToast(`Purchase order cancelled for ${item.description} (${item.region}).`);
    } else {
      showToast(data.error || "Failed to cancel purchase order.", true);
    }
  } catch (err) {
    console.error("Failed to cancel PO:", err);
    showToast(err.message || "Error cancelling purchase order.", true);
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
    setUpdating(false);
  }
}

// =============================================================================
// TAB 1: DASHBOARD RENDERING
// =============================================================================
function renderDashboard() {
  // Update KPI Cards
  const evaluatedMaster = getEvaluatedMaster();
  const filtered = state.selectedRegion === "All" ? evaluatedMaster : evaluatedMaster.filter((r) => r.region === state.selectedRegion);
  const urgentCount = filtered.filter((r) => r.risk_level === "High").length;
  const highDemandCount = filtered.filter((r) => r.demand_class === "High").length;
  const discountCount = filtered.filter((r) => r.discount_pct > 0).length;
  const expiryCount = filtered.filter((r) => ["Expiring Soon", "Expiry Risk", "Expired"].includes(r.expiry_status)).length;

  const uniqueProductCount = new Set(filtered.map((r) => r.stock_code)).size;
  dom.kpiTotalProducts.textContent = uniqueProductCount.toLocaleString();
  if (dom.kpiTotalProductsNote) {
    dom.kpiTotalProductsNote.textContent = `Unique products (${filtered.length.toLocaleString()} region series)`;
  }
  dom.kpiHighDemand.textContent = highDemandCount.toLocaleString();
  dom.kpiUrgentRisks.textContent = urgentCount.toLocaleString();
  dom.kpiDiscountCount.textContent = discountCount.toLocaleString();
  dom.kpiExpiryWarnings.textContent = expiryCount.toLocaleString();

  // Update Financial Exposure KPIs ("What's at Stake in £")
  const fin = computeFinancialExposure(filtered);
  if (dom.kpiFinInventoryValue) {
    dom.kpiFinInventoryValue.textContent = formatGBP(fin.totalInventoryValue);
    dom.kpiFinInventoryNote.textContent = `${Math.round(fin.totalUnitsOnHand).toLocaleString()} units on hand at retail price`;
  }
  if (dom.kpiFinWeeklyRevenue) {
    dom.kpiFinWeeklyRevenue.textContent = formatGBP(fin.projectedWeeklyRevenue);
    const trashedRev = (state.trash || []).reduce((s, x) => s + Number(x.weekly_revenue_gbp || 0), 0);
    dom.kpiFinWeeklyRevenueNote.textContent = trashedRev > 0
      ? `Active forecast (-${formatGBP(trashedRev)}/wk in Trash)`
      : "From active weekly forecast";
  }
  if (dom.kpiFinRevenueRisk) {
    dom.kpiFinRevenueRisk.textContent = formatGBP(fin.revenueAtRisk);
    dom.kpiFinRevenueRiskNote.textContent =
      fin.highRiskCount > 0
        ? `Across ${fin.highRiskCount.toLocaleString()} high-risk stockout${fin.highRiskCount === 1 ? "" : "s"}`
        : "No high-risk stockouts";
  }
  if (dom.kpiFinWastage) {
    dom.kpiFinWastage.textContent = formatGBP(fin.atRiskWastage);
    dom.kpiFinWastageNote.textContent =
      fin.wastageUnitsTotal > 0
        ? `${Math.round(fin.wastageUnitsTotal).toLocaleString()} perishable units projected unsold`
        : "No perishable expiry loss projected";
  }
  if (dom.kpiFinMarginSaved) {
    dom.kpiFinMarginSaved.textContent = formatGBP(fin.projectedMarginSaved);
    dom.kpiFinMarginSavedNote.textContent =
      fin.markdownCount > 0
        ? `From ${fin.markdownCount.toLocaleString()} suggested markdown${fin.markdownCount === 1 ? "" : "s"}`
        : "No markdowns suggested";
  }

  const poMap = getActivePoMap();
  const horizonDays = getGlobalDemandDays();

  if (dom.thExpectedDemandLabel) {
    dom.thExpectedDemandLabel.textContent = formatDemandHeaderLabel(horizonDays);
  }
  if (dom.thExpectedDemandTip) {
    dom.thExpectedDemandTip.setAttribute(
      "data-tip",
      horizonDays === 7
        ? "Estimated units customers will buy over the next 7 days."
        : `Estimated units customers will buy in ${horizonDays} day${horizonDays === 1 ? "" : "s"} (scaled from next-week ML rate).`
    );
  }

  // Render Table
  const rows = getFilteredRows();
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / state.pageSize));

  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageRows = rows.slice(startIdx, startIdx + state.pageSize);

  dom.dashboardTableBody.innerHTML = "";

  if (pageRows.length === 0) {
    dom.dashboardTableBody.innerHTML = `<tr><td colspan="11" style="text-align:center; padding: 2.5rem; color: var(--text-muted);">No products match your filters.</td></tr>`;
  } else {
    pageRows.forEach((r) => {
      const tr = document.createElement("tr");
      if (state.activeItem && state.activeItem.stock_code === r.stock_code && state.activeItem.region === r.region) {
        tr.classList.add("row-selected");
      }

      // Badges
      let coldBadge = "";
      if (r.forecast_confidence && r.forecast_confidence.startsWith("Low")) {
        coldBadge = `<span class="badge badge-coldstart" title="New item with short or no past sales history">Low confidence</span>`;
      }

      // Stock bar math
      const stock = r.current_stock;
      const rop = r.reorder_point;
      const ltd = r.lead_time_demand;

      let barColor = "fill-success";
      if (stock < ltd) barColor = "fill-danger";
      else if (stock < rop) barColor = "fill-warning";

      const maxScale = Math.max(rop * 1.5, stock * 1.1, 1);
      const pct = Math.min(100, Math.max(5, Math.round((stock / maxScale) * 100)));

      // Risk badge class
      const riskClass = `badge-risk-${r.risk_level.toLowerCase()}`;
      const demandClass = `badge-demand-${r.demand_class.toLowerCase()}`;

      // Expiry status badge
      let expiryHtml = `<span style="color:var(--text-muted);">-</span>`;
      if (r.product_type === "Perishable") {
        let badgeColor = "badge-risk-low";
        if (r.expiry_status === "Expired" || r.expiry_status === "Expiry Risk") badgeColor = "badge-risk-high";
        else if (r.expiry_status === "Expiring Soon") badgeColor = "badge-risk-medium";
        expiryHtml = `<span class="badge ${badgeColor}">${r.expiry_status}</span>`;
      }

      // Discount text
      const discountHtml = r.discount_pct > 0
        ? `<strong style="color:var(--primary);">${r.discount_pct}%</strong>`
        : `<span style="color:var(--text-muted);">-</span>`;

      const activePo = poMap.get(`${r.stock_code}__${r.region}`);
      const poDashBadge = activePo
        ? `<div style="margin-top:3px;"><span class="badge badge-po-ordered">PO Ordered (${activePo.ordered_qty})</span></div>`
        : "";

      const rowDays = getProductDemandDays(r);
      const demandUnits = computeDemandForDays(r.forecast_next_week, rowDays);
      const horizonBadge = rowDays !== horizonDays
        ? ` <span class="badge badge-horizon" title="Custom ${rowDays}-day demand prediction set for this product">${rowDays}d</span>`
        : "";

      tr.innerHTML = `
        <td>
          <div style="font-weight: 600; color: var(--text-main); line-height: 1.3;">
            ${escapeHtml(r.description)}
          </div>
          <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;">
            <code>${escapeHtml(r.stock_code)}</code>
            ${coldBadge}
          </div>
        </td>
        <td>${escapeHtml(r.region)}</td>
        <td><span class="badge ${demandClass}">${r.demand_class}</span></td>
        <td style="font-weight: 600;">${demandUnits.toLocaleString()}${horizonBadge}</td>
        <td>
          <div class="stock-bar-container">
            <div class="stock-bar-track">
              <div class="stock-bar-fill ${barColor}" style="width: ${pct}%;"></div>
            </div>
            <div class="stock-bar-labels">
              <span><strong>${Math.round(stock)}</strong> in stock</span>
              <span>${Math.round(rop)} reorder</span>
            </div>
          </div>
        </td>
        <td>${r.days_of_cover >= 999 ? '999+' : Math.round(r.days_of_cover) + ' d'}</td>
        <td><span class="badge ${riskClass}">${r.risk_level}</span></td>
        <td style="font-weight: 700; color: ${r.recommended_order_qty > 0 ? 'var(--primary)' : 'inherit'};">
          ${r.recommended_order_qty > 0 ? Math.round(r.recommended_order_qty).toLocaleString() : '0'}
          ${poDashBadge}
        </td>
        <td>${expiryHtml}</td>
        <td>${discountHtml}</td>
        <td>
          <div style="display:flex; gap:0.35rem; align-items:center;">
            <button class="btn btn-sm btn-primary btn-edit-product" type="button" title="Edit product parameters & overrides">✏️ Edit</button>
            <button class="btn btn-sm btn-secondary btn-inspect" type="button" title="View details & sales chart">Details</button>
          </div>
        </td>
      `;

      const btnEdit = tr.querySelector(".btn-edit-product");
      if (btnEdit) {
        btnEdit.addEventListener("click", (e) => {
          e.stopPropagation();
          openEditModal(r);
        });
      }
      const btnInspect = tr.querySelector(".btn-inspect");
      if (btnInspect) {
        btnInspect.addEventListener("click", (e) => {
          e.stopPropagation();
          selectProductRow(r, tr);
        });
      }
      tr.addEventListener("click", () => selectProductRow(r, tr));
      dom.dashboardTableBody.appendChild(tr);
    });
  }

  // Update Pagination Controls
  const displayStart = total === 0 ? 0 : startIdx + 1;
  const displayEnd = Math.min(startIdx + state.pageSize, total);
  dom.dashboardPageInfo.textContent = `Showing ${displayStart} to ${displayEnd} of ${total} items`;
  dom.dashboardPageNum.textContent = `Page ${state.currentPage} of ${totalPages}`;
  dom.btnPrevPage.disabled = state.currentPage <= 1;
  dom.btnNextPage.disabled = state.currentPage >= totalPages;
}

// =============================================================================
// TAB 2: BUFFER & REORDERS RENDERING
// =============================================================================
function renderReordersTab() {
  const evaluatedMaster = getEvaluatedMaster();
  const filtered = state.selectedRegion === "All" ? evaluatedMaster : evaluatedMaster.filter((r) => r.region === state.selectedRegion);
  const needOrder = filtered.filter((r) => r.recommended_order_qty > 0);

  const urgentCount = filtered.filter((r) => r.risk_level === "High").length;
  const soonCount = filtered.filter((r) => r.risk_level === "Medium").length;
  const okCount = filtered.filter((r) => r.risk_level === "Low").length;
  const totalUnits = needOrder.reduce((acc, r) => acc + r.recommended_order_qty, 0);
  const totalValue = needOrder.reduce((acc, r) => acc + r.order_value_gbp, 0);

  dom.reorderKpiCount.textContent = needOrder.length.toLocaleString();
  dom.reorderKpiUrgent.textContent = urgentCount.toLocaleString();
  dom.reorderKpiSoon.textContent = soonCount.toLocaleString();
  dom.reorderKpiOk.textContent = okCount.toLocaleString();
  dom.reorderKpiUnits.textContent = totalUnits.toLocaleString();
  dom.reorderKpiValue.textContent = `£${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Table sorted by urgency: High -> Medium -> Low (ensure active POs always appear)
  const poMap = getActivePoMap();
  const activePoInRegion = filtered.filter((r) => poMap.has(`${r.stock_code}__${r.region}`));
  if (dom.activePoBadge) {
    dom.activePoBadge.textContent = `${activePoInRegion.length} Active PO${activePoInRegion.length === 1 ? "" : "s"}`;
  }

  const orderRank = { High: 3, Medium: 2, Low: 1 };
  const sorted = [...filtered].sort((a, b) => {
    const aHasPo = poMap.has(`${a.stock_code}__${a.region}`) ? 1 : 0;
    const bHasPo = poMap.has(`${b.stock_code}__${b.region}`) ? 1 : 0;
    if (bHasPo !== aHasPo) return bHasPo - aHasPo;
    return (orderRank[b.risk_level] || 0) - (orderRank[a.risk_level] || 0) || b.recommended_order_qty - a.recommended_order_qty;
  });

  const displayRows = [];
  const seenKeys = new Set();
  sorted.forEach((r) => {
    const key = `${r.stock_code}__${r.region}`;
    if (displayRows.length < 100 || poMap.has(key)) {
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        displayRows.push(r);
      }
    }
  });

  if (dom.reorderShowingBadge) {
    dom.reorderShowingBadge.textContent =
      displayRows.length < filtered.length
        ? `Showing Top ${displayRows.length} of ${filtered.length.toLocaleString()} (CSV has all ${needOrder.length.toLocaleString()})`
        : `Showing all ${displayRows.length.toLocaleString()}`;
  }

  dom.reorderTableBody.innerHTML = "";
  displayRows.forEach((r) => {
    const tr = document.createElement("tr");
    if (state.activeItem && state.activeItem.stock_code === r.stock_code && state.activeItem.region === r.region) {
      tr.classList.add("row-selected");
    }
    const riskClass = `badge-risk-${r.risk_level.toLowerCase()}`;
    const demandClass = `badge-demand-${r.demand_class.toLowerCase()}`;
    const po = poMap.get(`${r.stock_code}__${r.region}`);

    let poStatusHtml = `<span style="color:var(--text-muted); font-size:0.78rem;">No order needed</span>`;
    let poActionBtnHtml = "";
    if (po) {
      const etaSub = formatEtaLabel(po.expected_arrival_date);
      poStatusHtml = `
        <div class="po-status-cell">
          <span class="badge badge-po-ordered">Ordered · ${po.ordered_qty} units</span>
          <span class="po-eta-text">ETA ${escapeHtml(po.expected_arrival_date)} (${escapeHtml(etaSub)})</span>
        </div>
      `;
      poActionBtnHtml = `
        <button class="btn btn-sm btn-po-receive" type="button" title="Add ${po.ordered_qty} ordered units to current stock and clear alert">✓ Mark Received</button>
        <button class="btn btn-sm btn-po-cancel" type="button" title="Cancel this pending purchase order">✕ Cancel</button>
      `;
    } else if (r.recommended_order_qty > 0) {
      poStatusHtml = `<span class="badge badge-po-pending">Not Ordered</span>`;
      poActionBtnHtml = `<button class="btn btn-sm btn-po-order" type="button" title="Specify order units and place PO (Suggested: ${Math.round(r.recommended_order_qty)})">Order</button>`;
    } else {
      poActionBtnHtml = `<button class="btn btn-sm btn-po-order btn-po-custom" type="button" title="Place a custom purchase order">Order</button>`;
    }

    tr.innerHTML = `
      <td>
        <div style="font-weight: 600;">${escapeHtml(r.description)}</div>
        <div style="font-size: 0.72rem; color: var(--text-muted);"><code>${escapeHtml(r.stock_code)}</code></div>
      </td>
      <td>${escapeHtml(r.region)}</td>
      <td><span class="badge ${demandClass}">${r.demand_class}</span></td>
      <td><strong>${Math.round(r.current_stock)}</strong></td>
      <td>${Math.round(r.safety_stock)}</td>
      <td>${Math.round(r.reorder_point)}</td>
      <td>${r.days_of_cover >= 999 ? '999+' : Math.round(r.days_of_cover) + ' d'}</td>
      <td style="font-weight: 700; color: ${r.recommended_order_qty > 0 ? 'var(--primary)' : 'inherit'};">
        ${Math.round(r.recommended_order_qty).toLocaleString()}
      </td>
      <td>${formatGBP(r.order_cost_est_gbp)}</td>
      <td><span class="badge ${riskClass}">${r.risk_level}</span></td>
      <td>${poStatusHtml}</td>
      <td>
        <div class="po-action-group">
          ${poActionBtnHtml}
          <button class="btn btn-sm btn-primary btn-edit-product" type="button" title="Edit product parameters & overrides">✏️ Edit</button>
          <button class="btn btn-sm btn-secondary btn-inspect" type="button" title="View details & sales chart">Details</button>
        </div>
      </td>
    `;

    const btnPoOrder = tr.querySelector(".btn-po-order");
    if (btnPoOrder) {
      btnPoOrder.addEventListener("click", (e) => {
        e.stopPropagation();
        openPlaceOrderModal(r);
      });
    }
    const btnPoReceive = tr.querySelector(".btn-po-receive");
    if (btnPoReceive) {
      btnPoReceive.addEventListener("click", (e) => {
        e.stopPropagation();
        markPurchaseOrderReceived(r, btnPoReceive);
      });
    }
    const btnPoCancel = tr.querySelector(".btn-po-cancel");
    if (btnPoCancel) {
      btnPoCancel.addEventListener("click", (e) => {
        e.stopPropagation();
        cancelPurchaseOrder(r, btnPoCancel);
      });
    }
    const btnEdit = tr.querySelector(".btn-edit-product");
    if (btnEdit) {
      btnEdit.addEventListener("click", (e) => {
        e.stopPropagation();
        openEditModal(r);
      });
    }
    const btnInspect = tr.querySelector(".btn-inspect");
    if (btnInspect) {
      btnInspect.addEventListener("click", (e) => {
        e.stopPropagation();
        selectProductRow(r, tr);
      });
    }
    tr.addEventListener("click", () => selectProductRow(r, tr));
    dom.reorderTableBody.appendChild(tr);
  });

  const dynamicOverview = computeOverviewFromRows(evaluatedMaster);

  // Small breakdown table: Demand Class
  if (dynamicOverview.by_demand_class) {
    dom.tableByDemandClass.innerHTML = "";
    dynamicOverview.by_demand_class.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${escapeHtml(row["Demand Level"])}</strong></td>
        <td class="text-danger">${row["High"] || 0}</td>
        <td class="text-warning">${row["Medium"] || 0}</td>
        <td class="text-success">${row["Low"] || 0}</td>
      `;
      dom.tableByDemandClass.appendChild(tr);
    });
  }

  // Small breakdown table: Region
  if (dynamicOverview.by_region) {
    dom.tableByRegion.innerHTML = "";
    dynamicOverview.by_region.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${escapeHtml(row["Region"])}</strong></td>
        <td>${row["Products"]}</td>
        <td class="text-danger">${row["Urgent Items"]}</td>
        <td>${row["Units to Order"].toLocaleString()}</td>
        <td>£${row["Order Value (£)"].toLocaleString()}</td>
      `;
      dom.tableByRegion.appendChild(tr);
    });
  }
}

// =============================================================================
// TAB 3: DISCOUNTS RENDERING
// =============================================================================
function renderDiscountsTab() {
  const evaluatedMaster = getEvaluatedMaster();
  const filtered = state.selectedRegion === "All" ? evaluatedMaster : evaluatedMaster.filter((r) => r.region === state.selectedRegion);

  // Discount suggestions (Low-demand & expiry-risk products with discount_pct > 0)
  const discountItems = filtered.filter((r) => r.discount_pct > 0).sort((a, b) => b.discount_pct - a.discount_pct);
  dom.discountCountBadge.textContent = `${discountItems.length} Items`;
  dom.discountTableBody.innerHTML = "";

  if (discountItems.length === 0) {
    dom.discountTableBody.innerHTML = `<tr><td colspan="11" style="text-align:center; padding: 2rem; color:var(--text-muted);">No discount markdowns recommended at this time.</td></tr>`;
  } else {
    discountItems.forEach((r) => {
      const tr = document.createElement("tr");
      if (state.activeItem && state.activeItem.stock_code === r.stock_code && state.activeItem.region === r.region) {
        tr.classList.add("row-selected");
      }
      const marginChangeText = r.weekly_margin_change >= 0 ? `+£${r.weekly_margin_change.toFixed(2)}` : `-£${Math.abs(r.weekly_margin_change).toFixed(2)}`;
      const marginColor = r.weekly_margin_change >= 0 ? "text-success" : "text-muted";

      tr.innerHTML = `
        <td>
          <div style="font-weight: 600;">${escapeHtml(r.description)}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);"><code>${escapeHtml(r.stock_code)}</code></div>
        </td>
        <td>${escapeHtml(r.region)}</td>
        <td>£${r.unit_price.toFixed(2)}</td>
        <td><span class="badge badge-accent">${r.discount_pct}% OFF</span></td>
        <td><strong>£${r.discounted_price.toFixed(2)}</strong></td>
        <td>${Math.round(r.current_stock)}</td>
        <td>${Math.round(r.days_to_clear_before)} d</td>
        <td><strong>${Math.round(r.days_to_clear_after)} d</strong></td>
        <td class="${marginColor}">${marginChangeText}/wk</td>
        <td style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(r.discount_reason)}</td>
        <td>
          <div style="display:flex; gap:0.35rem; align-items:center;">
            <button class="btn btn-sm btn-primary btn-edit-product" type="button" title="Edit product parameters & overrides">✏️ Edit</button>
            <button class="btn btn-sm btn-secondary btn-inspect" type="button" title="View details & sales chart">Details</button>
          </div>
        </td>
      `;

      const btnEdit = tr.querySelector(".btn-edit-product");
      if (btnEdit) {
        btnEdit.addEventListener("click", (e) => {
          e.stopPropagation();
          openEditModal(r);
        });
      }
      const btnInspect = tr.querySelector(".btn-inspect");
      if (btnInspect) {
        btnInspect.addEventListener("click", (e) => {
          e.stopPropagation();
          selectProductRow(r, tr);
        });
      }
      tr.addEventListener("click", () => selectProductRow(r, tr));
      dom.discountTableBody.appendChild(tr);
    });
  }
}

// =============================================================================
// TAB 4: EXPIRY & PERISHABLES RENDERING
// =============================================================================
function renderExpiryTab() {
  const evaluatedMaster = getEvaluatedMaster();
  const filtered = state.selectedRegion === "All" ? evaluatedMaster : evaluatedMaster.filter((r) => r.region === state.selectedRegion);

  const perishables = filtered.filter((r) => r.product_type === "Perishable").sort((a, b) => (b.wastage_value || 0) - (a.wastage_value || 0));
  dom.perishableCountBadge.textContent = `${perishables.length} Perishable Items`;
  dom.perishableTableBody.innerHTML = "";

  if (perishables.length === 0) {
    dom.perishableTableBody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding: 2rem; color:var(--text-muted);">No items currently flagged as perishable. You can mark items as perishable from their side drawer.</td></tr>`;
  } else {
    perishables.forEach((r) => {
      const tr = document.createElement("tr");
      if (state.activeItem && state.activeItem.stock_code === r.stock_code && state.activeItem.region === r.region) {
        tr.classList.add("row-selected");
      }
      let badgeColor = "badge-risk-low";
      if (r.expiry_status === "Expired" || r.expiry_status === "Expiry Risk") badgeColor = "badge-risk-high";
      else if (r.expiry_status === "Expiring Soon") badgeColor = "badge-risk-medium";

      const expiryDaysRounded = r.days_to_expiry !== null ? Math.round(r.days_to_expiry) : null;
      const expiryDaysLabel = expiryDaysRounded !== null
        ? `${expiryDaysRounded} ${Math.abs(expiryDaysRounded) === 1 ? "day" : "days"}`
        : "N/A";

      tr.innerHTML = `
        <td>
          <div style="font-weight: 600;">${escapeHtml(r.description)}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);"><code>${escapeHtml(r.stock_code)}</code></div>
        </td>
        <td>${escapeHtml(r.region)}</td>
        <td>${Math.round(r.current_stock).toLocaleString()}</td>
        <td><strong>${expiryDaysLabel}</strong></td>
        <td><span class="badge ${badgeColor}">${r.expiry_status}</span></td>
        <td>${Math.round(r.expected_sold_before_expiry || 0).toLocaleString()} units</td>
        <td class="${r.wastage_units > 0 ? 'text-danger' : ''}">${Math.round(r.wastage_units || 0).toLocaleString()}</td>
        <td class="${r.wastage_value > 0 ? 'text-danger' : ''}">${formatGBP(r.wastage_value || 0)}</td>
        <td><span class="badge badge-info">${escapeHtml(r.action)}</span></td>
        <td>
          <div style="display:flex; gap:0.35rem; align-items:center;">
            <button class="btn btn-sm btn-primary btn-edit-product" type="button" title="Edit product parameters & overrides">✏️ Edit</button>
            <button class="btn btn-sm btn-secondary btn-inspect" type="button" title="View details & sales chart">Details</button>
          </div>
        </td>
      `;

      const btnEditP = tr.querySelector(".btn-edit-product");
      if (btnEditP) {
        btnEditP.addEventListener("click", (e) => {
          e.stopPropagation();
          openEditModal(r);
        });
      }
      const btnInspectP = tr.querySelector(".btn-inspect");
      if (btnInspectP) {
        btnInspectP.addEventListener("click", (e) => {
          e.stopPropagation();
          selectProductRow(r, tr);
        });
      }
      tr.addEventListener("click", () => selectProductRow(r, tr));
      dom.perishableTableBody.appendChild(tr);
    });
  }
}

// =============================================================================
// CHARTS: DASHBOARD
// =============================================================================
async function renderWeeklyTrendChart() {
  const ctx = document.getElementById("chartWeeklyTrend");
  if (!ctx) return;

  try {
    const res = await fetch(`/api/weekly_trend?region=${encodeURIComponent(state.selectedRegion)}`);
    const data = await res.json();
    if (!data.success) return;

    const labels = data.trend.map((d) => d.week);
    const values = data.trend.map((d) => d.demand);

    if (state.charts.weeklyTrend) {
      state.charts.weeklyTrend.destroy();
    }

    state.charts.weeklyTrend = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Total Units Sold",
            data: values,
            borderColor: "#2563EB",
            backgroundColor: "rgba(37, 99, 235, 0.08)",
            fill: true,
            tension: 0.3,
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (item) => `Weekly sales: ${item.raw.toLocaleString()} units`,
            },
          },
        },
        scales: {
          x: {
            ticks: { maxTicksLimit: 8 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            grid: { color: "rgba(100, 116, 139, 0.1)" },
          },
        },
      },
    });
  } catch (err) {
    console.error("Failed to load weekly trend:", err);
  }
}

function renderDemandDonutChart() {
  const ctx = document.getElementById("chartDemandDonut");
  if (!ctx) return;

  const filtered = state.selectedRegion === "All" ? state.master : state.master.filter((r) => r.region === state.selectedRegion);
  const high = filtered.filter((r) => r.demand_class === "High").length;
  const med = filtered.filter((r) => r.demand_class === "Medium").length;
  const low = filtered.filter((r) => r.demand_class === "Low").length;

  if (state.charts.demandDonut) {
    state.charts.demandDonut.destroy();
  }

  state.charts.demandDonut = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["High Demand", "Medium Demand", "Low Demand"],
      datasets: [
        {
          data: [high, med, low],
          backgroundColor: ["#1D4ED8", "#3B82F6", "#93C5FD"],
          hoverBackgroundColor: ["#1E40AF", "#2563EB", "#60A5FA"],
          borderWidth: 2,
          borderColor: "transparent",
          hoverOffset: 18,
          borderRadius: 6,
          spacing: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      animation: {
        animateScale: true,
        animateRotate: true,
      },
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 12, font: { size: 12, family: "'Plus Jakarta Sans', sans-serif" }, padding: 14 },
        },
        tooltip: {
          callbacks: {
            label: (item) => ` ${item.label}: ${item.raw.toLocaleString()} products`,
          },
        },
      },
    },
  });
}

// =============================================================================
// SLIDE-OUT PRODUCT DRAWER
// =============================================================================
function updateDrawerDemandMetric(item, daysOverride = null) {
  if (!item || !dom.drawerForecast) return;
  const rawVal = daysOverride !== null ? daysOverride : (dom.drawerDemandDays ? dom.drawerDemandDays.value : getProductDemandDays(item));
  const fallbackDays = getProductDemandDays(item);
  const days = normalizeDemandDays(rawVal, fallbackDays);
  const units = computeDemandForDays(item.forecast_next_week, days);
  const stock = Math.max(0, Math.round(item.current_stock || 0));

  if (dom.drawerDemandLabel) {
    dom.drawerDemandLabel.textContent = days === 7 ? "Expected Sales Next Week" : `Expected Sales (${days}d)`;
  }
  dom.drawerForecast.textContent = `${units.toLocaleString()} units`;

  if (dom.drawerDemandNote) {
    dom.drawerDemandNote.classList.remove("demand-ok", "demand-short");
    const diff = Math.round(stock - units);
    if (stock >= units) {
      dom.drawerDemandNote.classList.add("demand-ok");
      dom.drawerDemandNote.textContent = `Stock ${stock.toLocaleString()} · covers ${days}d (+${diff.toLocaleString()} spare)`;
    } else {
      dom.drawerDemandNote.classList.add("demand-short");
      dom.drawerDemandNote.textContent = `Stock ${stock.toLocaleString()} · short by ${Math.abs(diff).toLocaleString()} for ${days}d`;
    }
  }
  return days;
}

function updateDrawerEvaluationMetrics(rawItem, daysOverride = null) {
  if (!rawItem) return;
  const days = updateDrawerDemandMetric(rawItem, daysOverride);
  const evaluated = evaluateItemForDemandDays(rawItem, days);

  // Advice sentence: built from evaluated action and discount_reason
  let advice = evaluated.action || "Healthy - no action";
  if (evaluated.discount_reason && evaluated.discount_reason !== "No change") {
    advice += ` (${evaluated.discount_reason})`;
  }
  dom.drawerAdviceText.textContent = advice;

  const riskLower = (evaluated.risk_level || "Low").toLowerCase();
  const isUrgent = evaluated.risk_level === "High" || advice.toLowerCase().includes("urgent") || evaluated.reorder_status === "Urgent";
  if (isUrgent) {
    dom.drawerAdviceBox.classList.add("drawer-advice-urgent");
  } else {
    dom.drawerAdviceBox.classList.remove("drawer-advice-urgent");
  }

  dom.drawerAdviceBox.classList.remove("drawer-advice-low", "drawer-advice-medium", "drawer-advice-high");
  if (riskLower === "high" || riskLower === "medium" || riskLower === "low") {
    dom.drawerAdviceBox.classList.add(`drawer-advice-${riskLower}`);
  } else {
    dom.drawerAdviceBox.classList.add("drawer-advice-low");
  }

  if (dom.drawerAdviceTitle) {
    dom.drawerAdviceTitle.textContent =
      riskLower === "high" ? "Urgent: Reorder Now" : (riskLower === "medium" ? "Reorder Soon" : "Smart Reorder");
  }
  if (dom.drawerAdvicePill) {
    dom.drawerAdvicePill.textContent = `${evaluated.risk_level || "Low"} Risk`;
  }
  if (dom.drawerAdviceIcon) {
    if (riskLower === "high") {
      dom.drawerAdviceIcon.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
    } else if (riskLower === "medium") {
      dom.drawerAdviceIcon.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`;
    } else {
      dom.drawerAdviceIcon.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    }
  }

  const coverDays = Math.round(evaluated.days_of_cover);
  const orderUnits = Math.round(evaluated.recommended_order_qty);

  dom.drawerCover.textContent = evaluated.days_of_cover >= 999 ? "999+ days" : `${coverDays} days`;
  dom.drawerCover.classList.remove("metric-val-low", "metric-val-medium", "metric-val-high");
  dom.drawerCover.classList.add(`metric-val-${riskLower === "high" || riskLower === "medium" ? riskLower : "low"}`);

  dom.drawerBuffer.textContent = `${Math.round(evaluated.safety_stock)} units`;
  dom.drawerReorderPoint.textContent = `${Math.round(evaluated.reorder_point)} units`;

  const riskClass = `badge-risk-${riskLower}`;
  dom.drawerRiskBadge.innerHTML = `<span class="badge ${riskClass}">${evaluated.risk_level}</span>`;

  if (dom.drawerRiskBox) {
    dom.drawerRiskBox.classList.remove("metric-box-risk-low", "metric-box-risk-medium", "metric-box-risk-high");
    dom.drawerRiskBox.classList.add(`metric-box-risk-${riskLower === "high" || riskLower === "medium" ? riskLower : "low"}`);
  }
  if (dom.drawerRiskDesc) {
    const leadDays = Math.round(evaluated.lead_time_days || 7);
    if (evaluated.days_of_cover >= 999) {
      dom.drawerRiskDesc.textContent = "Healthy runway — 999+ days of stock left at current velocity";
    } else if (riskLower === "high") {
      dom.drawerRiskDesc.textContent = `Expected stockout in ${coverDays} days (delivery takes ${leadDays}d)`;
    } else if (riskLower === "medium") {
      dom.drawerRiskDesc.textContent = `Stock below reorder level (+buffer) for ${leadDays}d delivery — reorder soon`;
    } else {
      dom.drawerRiskDesc.textContent = `Healthy runway — ${coverDays}d of stock covers ${leadDays}d delivery`;
    }
  }

  dom.drawerSuggestedOrder.textContent = `${orderUnits} units`;
  dom.drawerSuggestedOrder.classList.remove("metric-val-order-positive", "metric-val-order-zero");
  dom.drawerSuggestedOrder.classList.add(orderUnits > 0 ? "metric-val-order-positive" : "metric-val-order-zero");

  renderDrawerCrossRegion(evaluated);
}

async function openSideDrawer(item) {
  const rawItem = findRawItem(item);
  const isRefreshingSame =
    Boolean(state.activeItem) &&
    state.activeItem.stock_code === rawItem.stock_code &&
    state.activeItem.region === rawItem.region &&
    Boolean(dom.drawer && dom.drawer.classList.contains("open"));
  state.activeItem = rawItem;

  // Set Header Information
  dom.drawerTitle.textContent = rawItem.description || "Product Details";
  dom.drawerCode.textContent = `Code: ${rawItem.stock_code} | Region: ${rawItem.region}`;
  dom.drawerSourceBadge.textContent = rawItem.source === "user-added" ? "User-Added" : "Dataset";

  if (dom.drawerDemandDays && !isRefreshingSame) {
    dom.drawerDemandDays.value = getProductDemandDays(rawItem);
  }
  updateDrawerEvaluationMetrics(rawItem);

  // Editable fields
  dom.drawerStockInput.value = Math.round(rawItem.current_stock);
  dom.drawerLeadInput.value = rawItem.lead_time_days;
  if (dom.drawerSaveAlert) {
    dom.drawerSaveAlert.style.display = "none";
  }

  const isPerish = rawItem.product_type === "Perishable";
  dom.drawerPerishToggle.checked = isPerish;
  dom.drawerExpiryGroup.style.display = isPerish ? "block" : "none";
  dom.drawerShelfDaysInput.value = rawItem.days_to_expiry !== null ? Math.round(rawItem.days_to_expiry) : (rawItem.shelf_life_days ? Math.round(rawItem.shelf_life_days) : "");

  // Pricing / Markdown Card
  if (rawItem.demand_class === "High") {
    dom.drawerDiscountText.innerHTML = `<strong>High Demand:</strong> Customers buy this item rapidly at full retail price (£${rawItem.unit_price.toFixed(2)}). No discount needed.`;
  } else if (rawItem.discount_pct > 0) {
    dom.drawerDiscountText.innerHTML = `
      <strong>Recommended Markdown: ${rawItem.discount_pct}% OFF</strong><br>
      New Price: <strong>£${rawItem.discounted_price.toFixed(2)}</strong> (was £${rawItem.unit_price.toFixed(2)})<br>
      Reason: ${escapeHtml(rawItem.discount_reason)}<br>
      <small style="color:var(--text-muted)">Days to clear stock drops from ${Math.round(rawItem.days_to_clear_before)}d to ${Math.round(rawItem.days_to_clear_after)}d.</small>
    `;
  } else {
    dom.drawerDiscountText.innerHTML = `Current Price: £${rawItem.unit_price.toFixed(2)}. Normal stock clearance pace; no markdown required.`;
  }

  // Delete button (enabled for all products)
  dom.btnDrawerDelete.style.display = "inline-flex";

  // Open drawer
  dom.drawer.classList.add("open");
  dom.drawer.setAttribute("aria-hidden", "false");
  dom.drawerBackdrop.classList.add("open");

  // Load mini chart
  const history = await fetchProductHistory(rawItem.stock_code, rawItem.region);
  renderDrawerMiniChart(history);
}

function renderDrawerCrossRegion(item) {
  if (!dom.drawerRegionTableBody || !item) return;

  const siblings = getEvaluatedMaster()
    .map((r) =>
      String(r.stock_code) === String(item.stock_code) && String(r.region) === String(item.region) ? item : r
    )
    .filter((r) => String(r.stock_code) === String(item.stock_code))
    .sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0) || (b.forecast_next_week || 0) - (a.forecast_next_week || 0));

  if (dom.drawerRegionCountBadge) {
    dom.drawerRegionCountBadge.textContent = `${siblings.length} Region${siblings.length === 1 ? "" : "s"}`;
  }

  const totalStock = siblings.reduce((sum, r) => sum + Math.round(r.current_stock || 0), 0);

  if (dom.drawerTransferHint) {
    dom.drawerTransferHint.classList.remove("has-surplus");
    const surplusRegions = siblings
      .map((r) => ({
        row: r,
        surplus: Math.floor((r.current_stock || 0) - (r.reorder_point || 0)),
      }))
      .filter((x) => x.row.risk_level === "Low" && x.surplus > 0)
      .sort((a, b) => b.surplus - a.surplus);

    const currentNeedsStock = item.risk_level !== "Low" || (item.current_stock || 0) < (item.reorder_point || 0);
    const otherSurplus = surplusRegions.find((x) => x.row.region !== item.region);
    const otherHighRisk = siblings.find((r) => r.region !== item.region && r.risk_level === "High");
    const currentSurplus = surplusRegions.find((x) => x.row.region === item.region);

    if (currentNeedsStock && otherSurplus) {
      dom.drawerTransferHint.classList.add("has-surplus");
      dom.drawerTransferHint.textContent = `Transfer Tip: ${otherSurplus.row.region} has +${otherSurplus.surplus.toLocaleString()} surplus units above reorder level that could help cover ${item.region}.`;
    } else if (currentSurplus && otherHighRisk) {
      dom.drawerTransferHint.classList.add("has-surplus");
      dom.drawerTransferHint.textContent = `Transfer Tip: ${item.region} has +${currentSurplus.surplus.toLocaleString()} surplus units that could help ${otherHighRisk.region} (High risk).`;
    } else if (siblings.length > 1) {
      dom.drawerTransferHint.textContent = `Total stock across ${siblings.length} regions: ${totalStock.toLocaleString()} units. Click any region below to inspect it.`;
    } else {
      dom.drawerTransferHint.textContent = `Stocked in 1 region (${item.region}) with ${totalStock.toLocaleString()} units on hand.`;
    }
  }

  dom.drawerRegionTableBody.innerHTML = "";
  if (siblings.length === 0) {
    dom.drawerRegionTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No regional records found.</td></tr>`;
    return;
  }

  siblings.forEach((r) => {
    const tr = document.createElement("tr");
    const isCurrent = r.region === item.region;
    if (isCurrent) {
      tr.classList.add("drawer-region-active");
    }
    const riskCls = `badge-risk-${(r.risk_level || "Low").toLowerCase()}`;
    const coverText = r.days_of_cover >= 999 ? "999+" : `${Math.round(r.days_of_cover || 0)}d`;

    tr.innerHTML = `
      <td>
        <span>${escapeHtml(r.region)}</span>
        ${isCurrent ? '<span class="drawer-region-current-pill">Current</span>' : ""}
      </td>
      <td><strong>${Math.round(r.current_stock || 0)}</strong> / ${Math.round(r.reorder_point || 0)}</td>
      <td>${Math.round(r.forecast_next_week || 0)}/wk</td>
      <td>${coverText}</td>
      <td><span class="badge ${riskCls}">${escapeHtml(r.risk_level || "Low")}</span></td>
    `;

    if (!isCurrent) {
      tr.title = `Click to inspect ${r.description} in ${r.region}`;
      tr.addEventListener("click", () => {
        openSideDrawer(r);
      });
    }
    dom.drawerRegionTableBody.appendChild(tr);
  });
}

function closeSideDrawer() {
  dom.drawer.classList.remove("open");
  dom.drawer.setAttribute("aria-hidden", "true");
  dom.drawerBackdrop.classList.remove("open");
  state.activeItem = null;
  if (state.charts.miniTrend) {
    state.charts.miniTrend.destroy();
    state.charts.miniTrend = null;
  }
}

function renderDrawerMiniChart(history) {
  const ctx = document.getElementById("drawerMiniChart");
  if (!ctx) return;

  if (state.charts.miniTrend) {
    state.charts.miniTrend.destroy();
  }

  const labels = history.map((h) => h.week);
  const values = history.map((h) => h.demand);

  state.charts.miniTrend = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Weekly Sales",
          data: values,
          borderColor: "#2563EB",
          backgroundColor: "rgba(37, 99, 235, 0.1)",
          fill: true,
          tension: 0.25,
          borderWidth: 2,
          pointRadius: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => `${item.raw} units`,
          },
        },
      },
      scales: {
        x: {
          ticks: { maxTicksLimit: 6, font: { size: 9 } },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: { font: { size: 9 } },
          grid: { color: "rgba(100, 116, 139, 0.1)" },
        },
      },
    },
  });
}

// =============================================================================
// EVENT LISTENERS & INITIALIZATION
// =============================================================================
function setupEventListeners() {
  // Navigation Tabs
  dom.navTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      dom.navTabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");

      dom.tabContents.forEach((c) => c.classList.remove("active"));
      const targetEl = document.getElementById(`tab-${target}`);
      if (targetEl) targetEl.classList.add("active");
      window.scrollTo({ top: 0, behavior: "auto" });
      if (target === "dashboard") {
        if (state.charts.weeklyTrend) state.charts.weeklyTrend.resize();
        if (state.charts.demandDonut) state.charts.demandDonut.resize();
      }
    });
  });

  // Region Filter Pills
  dom.regionPills.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    dom.regionPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");

    state.selectedRegion = pill.dataset.region;
    state.currentPage = 1;
    syncSettingsControls();
    renderDashboard();
    renderReordersTab();
    renderDiscountsTab();
    renderExpiryTab();
    renderWeeklyTrendChart();
    renderDemandDonutChart();
  });

  // Demand Level Pills (Dashboard)
  dom.demandPills.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    dom.demandPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");

    state.selectedDemand = pill.dataset.demand;
    state.currentPage = 1;
    renderDashboard();
  });

  // Search Input (debounced)
  let searchTimer = null;
  dom.dashboardSearch.addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.searchQuery = e.target.value.trim();
      state.currentPage = 1;
      renderDashboard();
    }, 200);
  });

  // Risk & Sort Selects
  dom.filterRisk.addEventListener("change", (e) => {
    state.selectedRisk = e.target.value;
    state.currentPage = 1;
    renderDashboard();
  });

  dom.sortDropdown.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderDashboard();
  });

  // Global Dashboard Demand Horizon (optional universal override when user enters days)
  if (dom.demandHorizonDays) {
    const syncAfterGlobalChange = () => {
      renderDashboard();
      renderReordersTab();
      renderExpiryTab();
      if (state.activeItem && dom.drawer && dom.drawer.classList.contains("open")) {
        const key = getProductKey(state.activeItem);
        if (!state.productDemandDays || !state.productDemandDays[key]) {
          if (dom.drawerDemandDays) dom.drawerDemandDays.value = getGlobalDemandDays();
          updateDrawerEvaluationMetrics(state.activeItem);
        }
      }
    };

    dom.demandHorizonDays.addEventListener("input", () => {
      const raw = dom.demandHorizonDays.value.trim();
      if (raw === "") {
        state.demandDays = null;
        syncAfterGlobalChange();
        return;
      }
      const parsed = parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 1) {
        state.demandDays = Math.min(365, parsed);
        syncAfterGlobalChange();
      }
    });
    const commitGlobalDays = () => {
      const raw = dom.demandHorizonDays.value.trim();
      if (raw === "") {
        dom.demandHorizonDays.value = "";
        state.demandDays = null;
      } else {
        const days = normalizeDemandDays(raw, 7);
        dom.demandHorizonDays.value = days;
        state.demandDays = days;
      }
      syncAfterGlobalChange();
    };
    dom.demandHorizonDays.addEventListener("change", commitGlobalDays);
    dom.demandHorizonDays.addEventListener("blur", commitGlobalDays);
  }

  // Per-Product Drawer Demand Horizon (preview inside drawer only; committed when Save Changes is clicked)
  if (dom.drawerDemandDays) {
    dom.drawerDemandDays.addEventListener("input", () => {
      const parsed = parseInt(dom.drawerDemandDays.value, 10);
      if (state.activeItem && Number.isFinite(parsed) && parsed >= 1) {
        updateDrawerEvaluationMetrics(state.activeItem, Math.min(365, parsed));
      }
    });
    const previewCommittedDrawerDays = () => {
      const fallback = state.activeItem ? getProductDemandDays(state.activeItem) : getGlobalDemandDays();
      const days = normalizeDemandDays(dom.drawerDemandDays.value, fallback);
      dom.drawerDemandDays.value = days;
      if (state.activeItem) {
        updateDrawerEvaluationMetrics(state.activeItem, days);
      }
    };
    dom.drawerDemandDays.addEventListener("change", previewCommittedDrawerDays);
    dom.drawerDemandDays.addEventListener("blur", previewCommittedDrawerDays);
  }

  // Pagination buttons
  dom.btnPrevPage.addEventListener("click", () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderDashboard();
    }
  });

  dom.btnNextPage.addEventListener("click", () => {
    state.currentPage++;
    renderDashboard();
  });

  // Side Drawer Controls
  dom.btnDrawerClose.addEventListener("click", closeSideDrawer);
  dom.drawerBackdrop.addEventListener("click", closeSideDrawer);

  dom.drawerPerishToggle.addEventListener("change", (e) => {
    dom.drawerExpiryGroup.style.display = e.target.checked ? "block" : "none";
  });

  // Drawer Save Product Edit
  dom.btnDrawerSave.addEventListener("click", async () => {
    if (!state.activeItem) return;
    setUpdating(true, "Saving changes...");

    const fallbackDays = getProductDemandDays(state.activeItem);
    const selectedDays = dom.drawerDemandDays
      ? normalizeDemandDays(dom.drawerDemandDays.value, fallbackDays)
      : fallbackDays;
    if (dom.drawerDemandDays) {
      dom.drawerDemandDays.value = selectedDays;
    }

    const payload = {
      stock_code: state.activeItem.stock_code,
      region: state.activeItem.region,
      current_stock: parseFloat(dom.drawerStockInput.value) || 0,
      lead_time_days: parseInt(dom.drawerLeadInput.value) || 7,
      perishable: dom.drawerPerishToggle.checked,
      shelf_life_days: dom.drawerPerishToggle.checked ? parseInt(dom.drawerShelfDaysInput.value) || 30 : null,
    };

    try {
      const res = await fetch("/api/product/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setProductDemandDays(data.product || state.activeItem, selectedDays);
        state.master = data.master;
        state.kpis = data.kpis;
        state.overview = data.overview;
        renderDashboard();
        renderReordersTab();
        renderDiscountsTab();
        renderExpiryTab();

        // Refresh Drawer with updated item
        if (data.product) {
          openSideDrawer(data.product);
        }
        if (dom.drawerSaveAlert) {
          dom.drawerSaveAlert.style.display = "flex";
          if (dom.drawerSaveAlertText) {
            dom.drawerSaveAlertText.textContent = "Custom overrides saved to MySQL database!";
          }
          setTimeout(() => {
            if (dom.drawerSaveAlert) dom.drawerSaveAlert.style.display = "none";
          }, 4000);
        }
        showToast("✓ Custom overrides saved to MySQL database!");
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (err) {
      console.error("Failed to edit product:", err);
      alert("Failed to save changes. Please try again.");
    } finally {
      setUpdating(false);
    }
  });

  // Drawer Delete Product (moves to Trash Bin)
  dom.btnDrawerDelete.addEventListener("click", async () => {
    if (!state.activeItem) return;
    const code = state.activeItem.stock_code;
    const desc = state.activeItem.description || code;
    if (!confirm(`Move '${desc}' (${code}) to the Trash Bin?\n\nIts stock and weekly revenue will be removed from active totals. You can restore it anytime from the Trash Bin or delete it permanently there.`)) return;

    setUpdating(true, `Moving ${code} to Trash Bin...`);
    try {
      const res = await fetch(`/api/product/${encodeURIComponent(code)}`, {
        method: "DELETE",
      });
      const data = await parseApiJson(res);
      if (data.success) {
        closeSideDrawer();
        state.master = data.master;
        state.kpis = data.kpis;
        state.overview = data.overview;
        state.purchaseOrders = data.purchase_orders || (state.purchaseOrders || []).filter((p) => p.stock_code !== code);
        state.trash = data.trash || [];
        renderTrashBin();
        renderDashboard();
        renderReordersTab();
        renderDiscountsTab();
        renderExpiryTab();
        renderWeeklyTrendChart();
        renderDemandDonutChart();
        fetchDatabaseStatus();
        showToast(data.message || `Moved ${code} to Trash Bin.`);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (err) {
      console.error("Failed to move product to Trash Bin:", err);
      alert(err.message || "Error moving product to Trash Bin.");
    } finally {
      setUpdating(false);
    }
  });

  // Drawer Open Full Edit Modal Button
  if (dom.btnDrawerOpenEditModal) {
    dom.btnDrawerOpenEditModal.addEventListener("click", () => {
      if (state.activeItem) {
        openEditModal(state.activeItem);
      }
    });
  }

  // Edit Modal: Perishable Toggle
  if (dom.editPerishToggle) {
    dom.editPerishToggle.addEventListener("change", (e) => {
      if (dom.editShelfGroup) {
        dom.editShelfGroup.style.display = e.target.checked ? "block" : "none";
      }
    });
  }

  // Edit Modal: Form Submit (Save Changes)
  if (dom.formEditProduct) {
    dom.formEditProduct.addEventListener("submit", async (e) => {
      e.preventDefault();
      setUpdating(true, "Saving product changes...");
      const code = dom.editStockCode.value.trim();
      const region = dom.editRegion.value.trim();
      const payload = {
        stock_code: code,
        region: region,
        name: dom.editName.value.trim(),
        price: parseFloat(dom.editPrice.value) || 0,
        current_stock: parseFloat(dom.editStock.value) || 0,
        lead_time_days: parseInt(dom.editLead.value) || 7,
        perishable: dom.editPerishToggle.checked,
        shelf_life_days: dom.editPerishToggle.checked ? parseInt(dom.editShelfDays.value) || 30 : null,
      };

      try {
        const res = await fetch("/api/product/edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          dom.modalEditProduct.classList.remove("open");
          dom.modalEditProduct.setAttribute("aria-hidden", "true");
          state.master = data.master;
          state.kpis = data.kpis;
          state.overview = data.overview;
          renderDashboard();
          renderReordersTab();
          renderDiscountsTab();
          renderExpiryTab();
          renderDemandDonutChart();

          if (data.product) {
            state.activeItem = data.product;
            if (dom.drawer && dom.drawer.classList.contains("open")) {
              openSideDrawer(data.product);
            }
          }
          showToast(`✓ Product ${code} (${payload.name}) updated successfully!`);
          fetchDatabaseStatus();
        } else {
          alert(`Error: ${data.error}`);
        }
      } catch (err) {
        console.error("Failed to edit product:", err);
        alert("Failed to save changes. Please try again.");
      } finally {
        setUpdating(false);
      }
    });
  }

  // Edit Modal: Delete Product Button (moves to Trash Bin)
  if (dom.btnModalDeleteProduct) {
    dom.btnModalDeleteProduct.addEventListener("click", async () => {
      const code = dom.editStockCode.value.trim();
      const name = dom.editName.value.trim() || code;
      if (!confirm(`Move '${name}' (${code}) to the Trash Bin?\n\nIts stock and weekly revenue will be removed from active totals. You can restore it anytime from the Trash Bin or delete it permanently there.`)) return;

      setUpdating(true, `Moving ${code} to Trash Bin...`);
      try {
        const res = await fetch(`/api/product/${encodeURIComponent(code)}`, {
          method: "DELETE",
        });
        const data = await parseApiJson(res);
        if (data.success) {
          dom.modalEditProduct.classList.remove("open");
          dom.modalEditProduct.setAttribute("aria-hidden", "true");
          closeSideDrawer();
          state.master = data.master;
          state.kpis = data.kpis;
          state.overview = data.overview;
          state.purchaseOrders = data.purchase_orders || (state.purchaseOrders || []).filter((p) => p.stock_code !== code);
          state.trash = data.trash || [];
          renderTrashBin();
          renderDashboard();
          renderReordersTab();
          renderDiscountsTab();
          renderExpiryTab();
          renderWeeklyTrendChart();
          renderDemandDonutChart();
          fetchDatabaseStatus();
          showToast(data.message || `Moved ${code} to Trash Bin.`);
        } else {
          alert(`Error: ${data.error}`);
        }
      } catch (err) {
        console.error("Failed to move product to Trash Bin:", err);
        alert(err.message || "Error moving product to Trash Bin.");
      } finally {
        setUpdating(false);
      }
    });
  }

  // Buffer & Reorders: Safety Service Level Control
  dom.safetyLevelControl.addEventListener("click", async (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    dom.safetyLevelControl.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const val = parseFloat(btn.dataset.val);
    setUpdating(true, "Recalculating buffer...");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_level: val }),
      });
      const data = await res.json();
      if (data.success) {
        state.master = data.master;
        state.kpis = data.kpis;
        state.overview = data.overview;
        renderDashboard();
        renderReordersTab();
        renderExpiryTab();
      }
    } catch (err) {
      console.error("Failed to update safety level:", err);
    } finally {
      setUpdating(false);
    }
  });

  // Delivery Days Slider - live dynamic update
  let leadTimeDebounceTimer = null;
  const applyLeadTimeChange = (val) => {
    clearTimeout(leadTimeDebounceTimer);
    leadTimeDebounceTimer = setTimeout(async () => {
      setUpdating(true, "Recalculating lead times & reorders...");
      try {
        const res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ default_lead_days: val }),
        });
        const data = await res.json();
        if (data.success) {
          state.master = data.master;
          state.kpis = data.kpis;
          state.overview = data.overview;
          renderDashboard();
          renderReordersTab();
          renderDiscountsTab();
          renderExpiryTab();
          renderDemandDonutChart();
        }
      } catch (err) {
        console.error("Failed to update lead time:", err);
      } finally {
        setUpdating(false);
      }
    }, 280);
  };

  dom.inputDeliveryDays.addEventListener("input", (e) => {
    const val = parseInt(e.target.value, 10);
    dom.valDeliveryDays.textContent = `${val} days`;
    applyLeadTimeChange(val);
  });

  dom.inputDeliveryDays.addEventListener("change", (e) => {
    const val = parseInt(e.target.value, 10);
    applyLeadTimeChange(val);
  });

  // Place PO Modal listeners
  if (dom.poOrderQty) {
    dom.poOrderQty.addEventListener("input", updatePoCostPreview);
  }
  if (dom.btnUseSuggestedQty) {
    dom.btnUseSuggestedQty.addEventListener("click", () => {
      if (!activePoModalItem) return;
      const suggested = Math.max(1, Math.round(activePoModalItem.recommended_order_qty || 1));
      dom.poOrderQty.value = suggested;
      updatePoCostPreview();
      dom.poOrderQty.focus();
    });
  }
  if (dom.formPlaceOrder) {
    dom.formPlaceOrder.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!activePoModalItem) return;
      const qty = parseInt(dom.poOrderQty.value, 10);
      const arrivalDays = dom.poArrivalDays ? parseInt(dom.poArrivalDays.value, 10) : null;
      const ok = await markPurchaseOrderOrdered(activePoModalItem, dom.btnSubmitPlaceOrder, qty, arrivalDays);
      if (ok && dom.modalPlaceOrder) {
        dom.modalPlaceOrder.classList.remove("open");
        dom.modalPlaceOrder.setAttribute("aria-hidden", "true");
        activePoModalItem = null;
      }
    });
  }

  // Trash Bin listeners
  if (dom.btnOpenTrashBin) {
    dom.btnOpenTrashBin.addEventListener("click", openTrashBinModal);
  }
  if (dom.btnEmptyTrash) {
    dom.btnEmptyTrash.addEventListener("click", emptyTrashBin);
  }

  // Modal Close buttons
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".modal").forEach((m) => {
        m.classList.remove("open");
        m.setAttribute("aria-hidden", "true");
      });
    });
  });

  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) {
        m.classList.remove("open");
        m.setAttribute("aria-hidden", "true");
      }
    });
  });

  // Dark / Light Theme Toggle
  const savedTheme = localStorage.getItem("nexstock-theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  dom.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("nexstock-theme", next);
  });

  // Floating Tooltips (?)
  initTooltips();
}

// =============================================================================
// FLOATING TOOLTIP PORTAL (?)
// =============================================================================
function initTooltips() {
  let tooltipEl = document.getElementById("globalTooltip");
  if (!tooltipEl) {
    tooltipEl = document.createElement("div");
    tooltipEl.id = "globalTooltip";
    tooltipEl.className = "floating-tooltip";
    tooltipEl.setAttribute("role", "tooltip");
    tooltipEl.setAttribute("aria-hidden", "true");

    const textNode = document.createElement("div");
    textNode.className = "floating-tooltip-text";

    const arrowNode = document.createElement("div");
    arrowNode.className = "floating-tooltip-arrow";

    tooltipEl.appendChild(textNode);
    tooltipEl.appendChild(arrowNode);
    document.body.appendChild(tooltipEl);
  }

  const textEl = tooltipEl.querySelector(".floating-tooltip-text");
  let activeTrigger = null;
  let isPinned = false;

  document.querySelectorAll(".tooltip-trigger").forEach((el) => {
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    if (!el.hasAttribute("role")) el.setAttribute("role", "button");
    if (!el.hasAttribute("aria-label") && el.dataset.tip) {
      el.setAttribute("aria-label", el.dataset.tip);
    }
    el.setAttribute("aria-expanded", "false");
  });

  function positionTooltip(trigger) {
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    if (
      (rect.width === 0 && rect.height === 0) ||
      rect.bottom < 0 ||
      rect.top > window.innerHeight ||
      rect.right < 0 ||
      rect.left > window.innerWidth
    ) {
      hideTooltip(true);
      return;
    }

    const scrollContainer = trigger.closest(".table-responsive");
    if (scrollContainer) {
      const containerRect = scrollContainer.getBoundingClientRect();
      if (rect.right < containerRect.left || rect.left > containerRect.right) {
        hideTooltip(true);
        return;
      }
    }

    tooltipEl.classList.remove("placement-bottom");
    tooltipEl.style.left = "0px";
    tooltipEl.style.top = "0px";

    const tipRect = tooltipEl.getBoundingClientRect();
    const gap = 10;
    const margin = 12;

    const triggerCenterX = rect.left + rect.width / 2;
    let left = triggerCenterX - tipRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tipRect.width - margin));

    // Always position above the ? button unless clipped at the top edge of viewport
    let top = rect.top - tipRect.height - gap;
    let placeBottom = false;
    if (top < 8) {
      top = rect.bottom + gap;
      placeBottom = true;
    }

    if (placeBottom) {
      tooltipEl.classList.add("placement-bottom");
    }

    const arrowLeft = Math.max(14, Math.min(triggerCenterX - left, tipRect.width - 14));
    tooltipEl.style.left = `${Math.round(left)}px`;
    tooltipEl.style.top = `${Math.round(top)}px`;
    tooltipEl.style.setProperty("--arrow-left", `${Math.round(arrowLeft)}px`);
  }

  function showTooltip(trigger, { pin = false } = {}) {
    const tipText = trigger.getAttribute("data-tip");
    if (!tipText) return;

    if (activeTrigger && activeTrigger !== trigger) {
      activeTrigger.classList.remove("active");
      activeTrigger.setAttribute("aria-expanded", "false");
    }

    activeTrigger = trigger;
    isPinned = Boolean(pin);
    activeTrigger.classList.add("active");
    activeTrigger.setAttribute("aria-expanded", "true");

    textEl.textContent = tipText;
    positionTooltip(trigger);

    tooltipEl.classList.add("visible");
    tooltipEl.setAttribute("aria-hidden", "false");
  }

  function hideTooltip(force = false) {
    if (!activeTrigger) return;
    if (isPinned && !force) return;

    activeTrigger.classList.remove("active");
    activeTrigger.setAttribute("aria-expanded", "false");
    activeTrigger = null;
    isPinned = false;

    tooltipEl.classList.remove("visible", "placement-bottom");
    tooltipEl.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("mouseover", (e) => {
    const trigger = e.target.closest(".tooltip-trigger");
    if (!trigger) return;
    if (activeTrigger === trigger) return;
    showTooltip(trigger, { pin: false });
  });

  document.addEventListener("mouseout", (e) => {
    const trigger = e.target.closest(".tooltip-trigger");
    if (!trigger) return;
    if (e.relatedTarget && trigger.contains(e.relatedTarget)) return;
    if (activeTrigger === trigger) {
      hideTooltip(false);
    }
  });

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.target.closest(".tooltip-trigger") && activeTrigger) {
        hideTooltip(true);
      }
    },
    true
  );

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest(".tooltip-trigger");
    if (!trigger) {
      if (e.target.closest(".nav-tab") && activeTrigger) {
        hideTooltip(true);
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    if (isPinned && activeTrigger === trigger) {
      hideTooltip(true);
    } else {
      showTooltip(trigger, { pin: true });
    }
  });

  document.addEventListener("focusin", (e) => {
    const trigger = e.target.closest(".tooltip-trigger");
    if (!trigger) return;
    if (activeTrigger === trigger) return;
    showTooltip(trigger, { pin: false });
  });

  document.addEventListener("focusout", (e) => {
    const trigger = e.target.closest(".tooltip-trigger");
    if (!trigger) return;
    if (activeTrigger === trigger) {
      const movedFocusToOtherElement = Boolean(e.relatedTarget && e.relatedTarget !== trigger);
      hideTooltip(movedFocusToOtherElement);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeTrigger) {
      hideTooltip(true);
      return;
    }
    const trigger = e.target.closest(".tooltip-trigger");
    if (trigger && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      if (isPinned && activeTrigger === trigger) {
        hideTooltip(true);
      } else {
        showTooltip(trigger, { pin: true });
      }
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      if (activeTrigger) {
        positionTooltip(activeTrigger);
      }
    },
    true
  );

  window.addEventListener("resize", () => {
    if (activeTrigger) {
      positionTooltip(activeTrigger);
    }
    if (state.charts.weeklyTrend) state.charts.weeklyTrend.resize();
    if (state.charts.demandDonut) state.charts.demandDonut.resize();
    if (state.charts.miniTrend) state.charts.miniTrend.resize();
  });
}

// Utility: escape HTML
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Database Status Checker
async function fetchDatabaseStatus() {
  try {
    const res = await fetch("/api/database/status");
    const data = await res.json();
    if (data.success && data.database && data.database.connected) {
      const db = data.database;
      const el = document.getElementById("dbStatusLabel");
      if (el) {
        el.textContent = `MySQL: ${db.database} (${db.products_count} prods)`;
      }
    }
  } catch (e) {
    console.warn("Database status check error:", e);
  }
}

// =============================================================================
// APP BOOTSTRAP
// =============================================================================
document.addEventListener("DOMContentLoaded", () => {
  state.productDemandDays = loadProductDemandDaysMap();
  setupEventListeners();
  fetchState();
  fetchDatabaseStatus();
});

