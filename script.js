const SUPABASE_URL = "https://nmyjqvukbypsiksgyxxd.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5teWpxdnVrYnlwc2lrc2d5eHhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3NzA5NzUsImV4cCI6MjA5MDM0Njk3NX0.iyy6i4evTmlLZxZkwPLCyq3f7PlA2w9PDZO4hVNbJGA";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentPage = 1,
  itemsPerPage = 10,
  historyData = [];

// Functions for Sidebar & Tabs
window.toggleSidebar = function () {
  document.getElementById("sidebar").classList.toggle("sidebar-closed");
  document.getElementById("sidebar-overlay").classList.toggle("show");
};

window.showTab = function (id) {
  document
    .querySelectorAll(".tab-content")
    .forEach((c) => c.classList.remove("active"));
  document
    .querySelectorAll(".nav-link")
    .forEach((n) => n.classList.remove("active"));
  document.getElementById("content-" + id).classList.add("active");
  document.getElementById("nav-" + id).classList.add("active");
  document.getElementById("tab-title").innerText =
    id === "dashboard" ? "Monitoring Dashboard" : id.toUpperCase();
  if (
    window.innerWidth < 768 &&
    !document.getElementById("sidebar").classList.contains("sidebar-closed")
  ) {
    window.toggleSidebar();
  }
};

// Clock Function
function updateClock() {
  const now = new Date();
  document.getElementById("clock").innerText = now.toLocaleTimeString("en-GB");
  document.getElementById("date").innerText = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
setInterval(updateClock, 1000);
updateClock();

// Chart Logic
const chartOpt = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: "bottom", labels: { boxWidth: 8, font: { size: 9 } } },
  },
};
const tempChart = new Chart(document.getElementById("tempChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [
      { label: "CS", borderColor: "#10b981", data: [] },
      { label: "AR", borderColor: "#6366f1", data: [] },
    ],
  },
  options: chartOpt,
});
const humChart = new Chart(document.getElementById("humChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [
      { label: "CS", borderColor: "#0ea5e9", data: [] },
      { label: "AR", borderColor: "#6366f1", data: [] },
    ],
  },
  options: chartOpt,
});

function getStatus(v) {
  return v === 1
    ? '<span class="text-refrig-600 font-black">ON</span>'
    : '<span class="text-slate-300">OFF</span>';
}

window.renderTable = function () {
  const tbody = document.getElementById("log-table-body"),
    start = (currentPage - 1) * itemsPerPage;
  tbody.innerHTML = "";
  historyData.slice(start, start + itemsPerPage).forEach((r) => {
    const d = new Date(r.device_time);
    tbody.insertAdjacentHTML(
      "beforeend",
      `<tr class="text-[10px] hover:bg-slate-50 transition-colors">
            <td class="px-6 py-4 font-bold text-slate-400">${d.toLocaleTimeString("en-GB")}<br><span class="text-[8px] font-normal uppercase">${d.toLocaleDateString("en-GB")}</span></td>
            <td class="px-4 py-4 font-extrabold text-slate-700">${r.temp_cs}°C / ${r.temp_ar}°C</td>
            <td class="px-4 py-4 font-bold text-slate-500">${r.hum_cs}% / ${r.hum_ar}%</td>
            <td class="px-6 py-4 text-right font-mono tracking-tight">${getStatus(r.compressor)} | ${getStatus(r.valve_cs)} | ${getStatus(r.valve_ar)}</td>
        </tr>`,
    );
  });
  document.getElementById("page-info").innerText =
    `Page ${currentPage} / ${Math.ceil(historyData.length / itemsPerPage) || 1}`;
  document.getElementById("btn-prev").disabled = currentPage === 1;
  document.getElementById("btn-next").disabled =
    start + itemsPerPage >= historyData.length;
};

window.nextPage = function () {
  currentPage++;
  window.renderTable();
};
window.prevPage = function () {
  currentPage--;
  window.renderTable();
};

function updateLive(n) {
  document.getElementById("cs-temp").innerHTML =
    `${n.temp_cs?.toFixed(1)}<span class="text-xl text-slate-200 ml-1">°C</span>`;
  document.getElementById("cs-hum").innerText = `${n.hum_cs?.toFixed(0)}%`;
  document.getElementById("ar-temp").innerHTML =
    `${n.temp_ar?.toFixed(1)}<span class="text-xl text-slate-200 ml-1">°C</span>`;
  document.getElementById("ar-hum").innerText = `${n.hum_ar?.toFixed(0)}%`;
  document.getElementById("status-comp").innerHTML =
    `<div class="flex items-center justify-end gap-1.5">${n.compressor === 1 ? '<div class="w-2 h-2 bg-refrig-500 rounded-full animate-pulse"></div>' : ""}${getStatus(n.compressor)}</div>`;
  document.getElementById("status-vcs").innerHTML = getStatus(n.valve_cs);
  document.getElementById("status-var").innerHTML = getStatus(n.valve_ar);
}

// Data Fetching
async function init() {
  const { data } = await db
    .from("cold_storage_logs")
    .select("*")
    .order("id", { ascending: false })
    .limit(100);
  if (data) {
    historyData = data;
    window.renderTable();
    tempChart.data.labels = [];
    tempChart.data.datasets[0].data = [];
    tempChart.data.datasets[1].data = [];
    humChart.data.labels = [];
    humChart.data.datasets[0].data = [];
    humChart.data.datasets[1].data = [];
    [...data]
      .reverse()
      .slice(-20)
      .forEach((r) => {
        const t = new Date(r.device_time).toLocaleTimeString("en-GB");
        tempChart.data.labels.push(t);
        tempChart.data.datasets[0].data.push(r.temp_cs);
        tempChart.data.datasets[1].data.push(r.temp_ar);
        humChart.data.labels.push(t);
        humChart.data.datasets[0].data.push(r.hum_cs);
        humChart.data.datasets[1].data.push(r.hum_ar);
      });
    tempChart.update();
    humChart.update();
  }
  const { data: rt } = await db
    .from("cold_storage_realtime")
    .select("*")
    .eq("id", 1)
    .single();
  if (rt) updateLive(rt);
}

// Channels
db.channel("rt")
  .on(
    "postgres_changes",
    { event: "UPDATE", schema: "public", table: "cold_storage_realtime" },
    (p) => updateLive(p.new),
  )
  .subscribe();
db.channel("log")
  .on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: "cold_storage_logs" },
    (p) => {
      historyData.unshift(p.new);
      if (historyData.length > 100) historyData.pop();
      window.renderTable();
    },
  )
  .subscribe();

init();

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    console.log("Aplikasi dibuka dari background! Refresh data...");
    init(); // Panggil ulang init untuk sinkronisasi data terbaru
  }
});
