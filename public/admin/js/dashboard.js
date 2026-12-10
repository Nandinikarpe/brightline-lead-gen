(function () {
  "use strict";

  var leads = [];
  var searchInput = document.getElementById("searchInput");
  var statusFilter = document.getElementById("statusFilter");
  var tbody = document.getElementById("leadsTableBody");
  var emptyState = document.getElementById("emptyState");
  var loadingState = document.getElementById("loadingState");

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function badgeClass(status) {
    return { New: "new", Contacted: "contacted", Qualified: "qualified", Lost: "lost" }[status] || "new";
  }

  // ---------- Auth guard ----------
  fetch("/api/auth/me", { credentials: "include" })
    .then(function (res) {
      if (!res.ok) throw new Error("not authenticated");
      return res.json();
    })
    .then(function (data) {
      document.getElementById("adminEmail").textContent = data.email;
      loadLeads();
    })
    .catch(function () {
      window.location.href = "login.html";
    });

  document.getElementById("logoutBtn").addEventListener("click", function () {
    fetch("/api/auth/logout", { method: "POST", credentials: "include" }).then(function () {
      window.location.href = "login.html";
    });
  });

  // ---------- Data ----------
  function loadLeads() {
    loadingState.style.display = "";
    fetch("/api/leads", { credentials: "include" })
      .then(function (res) {
        if (res.status === 401) {
          window.location.href = "login.html";
          return [];
        }
        return res.json();
      })
      .then(function (data) {
        leads = data || [];
        loadingState.style.display = "none";
        renderTable();
      })
      .catch(function () {
        loadingState.textContent = "Failed to load leads. Please refresh the page.";
      });
  }

  function renderKpis() {
    document.getElementById("kpiTotal").textContent = leads.length;
    document.getElementById("kpiNew").textContent = leads.filter(function (l) { return l.status === "New"; }).length;
    document.getElementById("kpiContacted").textContent = leads.filter(function (l) { return l.status === "Contacted"; }).length;
    document.getElementById("kpiQualified").textContent = leads.filter(function (l) { return l.status === "Qualified"; }).length;
  }

  function renderTable() {
    renderKpis();
    var q = searchInput.value.trim().toLowerCase();
    var statusQ = statusFilter.value;

    var filtered = leads.filter(function (l) {
      var haystack = (l.full_name + " " + l.email + " " + l.phone + " " + l.company).toLowerCase();
      var matchesQ = !q || haystack.indexOf(q) !== -1;
      var matchesStatus = !statusQ || l.status === statusQ;
      return matchesQ && matchesStatus;
    });

    tbody.innerHTML = "";
    if (filtered.length === 0) {
      emptyState.style.display = "";
      return;
    }
    emptyState.style.display = "none";

    filtered.forEach(function (l) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        '<td><div class="lead-name">' + escapeHtml(l.full_name) + '</div><div class="lead-sub">' + escapeHtml(l.company) + "</div></td>" +
        "<td>" + escapeHtml(l.email) + "</td>" +
        "<td>" + escapeHtml(l.phone) + "</td>" +
        "<td>" + escapeHtml(l.service) + "</td>" +
        '<td class="msg-cell" title="' + escapeHtml(l.message) + '">' + escapeHtml(l.message) + "</td>" +
        '<td><span class="badge ' + badgeClass(l.status) + '">' + escapeHtml(l.status) + "</span></td>" +
        "<td>" + escapeHtml((l.created_at || "").slice(0, 10)) + "</td>" +
        "<td></td>";

      var lastTd = tr.children[tr.children.length - 1];

      var select = document.createElement("select");
      select.className = "status-select";
      ["New", "Contacted", "Qualified", "Lost"].forEach(function (s) {
        var opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        if (s === l.status) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", function () {
        updateStatus(l.id, select.value);
      });
      lastTd.appendChild(select);

      var delBtn = document.createElement("button");
      delBtn.className = "del-btn";
      delBtn.title = "Delete lead";
      delBtn.innerHTML = "✕";
      delBtn.style.marginLeft = "8px";
      delBtn.addEventListener("click", function () {
        deleteLead(l.id);
      });
      lastTd.appendChild(delBtn);

      tbody.appendChild(tr);
    });
  }

  function updateStatus(id, status) {
    fetch("/api/leads/" + id + "/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    })
      .then(function (res) {
        if (!res.ok) throw new Error("Failed to update status");
        var lead = leads.find(function (l) { return l.id === id; });
        if (lead) lead.status = status;
        renderTable();
      })
      .catch(function () {
        alert("Could not update status. Please try again.");
        loadLeads();
      });
  }

  function deleteLead(id) {
    if (!window.confirm("Delete this lead? This cannot be undone.")) return;
    fetch("/api/leads/" + id, { method: "DELETE", credentials: "include" })
      .then(function (res) {
        if (!res.ok) throw new Error("Failed to delete lead");
        leads = leads.filter(function (l) { return l.id !== id; });
        renderTable();
      })
      .catch(function () {
        alert("Could not delete lead. Please try again.");
      });
  }

  searchInput.addEventListener("input", renderTable);
  statusFilter.addEventListener("change", renderTable);
  document.getElementById("clearBtn").addEventListener("click", function () {
    searchInput.value = "";
    statusFilter.value = "";
    renderTable();
  });
})();
