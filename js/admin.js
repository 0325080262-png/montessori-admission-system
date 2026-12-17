(() => {
  "use strict";

  const storage = window.OSMS_STORAGE;
  const session = storage.getData("session");
  const admin = storage.getData("admin");

  if (!session.adminId || !admin || session.adminId !== admin.id) {
    window.location.replace("admin-login.html");
    return;
  }

  const savedApplications = storage.getData("applications");
  const realApplications = savedApplications.filter(
    (application) => !application.isDemoData
  );
  if (realApplications.length !== savedApplications.length) {
    storage.saveData("applications", realApplications);
  }

  const applicationsTable = document.querySelector("#admin-applications-table");
  const searchInput = document.querySelector("#application-search");
  const classFilter = document.querySelector("#class-filter");
  const statusFilter = document.querySelector("#status-filter");
  const resultCount = document.querySelector("#application-result-count");
  const logoutButton = document.querySelector("#admin-logout-button");
  const adminSessionMessage = document.querySelector("#admin-session-message");
  const statusCardButtons = [...document.querySelectorAll("[data-status-filter]")];

  const statusClasses = {
    Pending: "status-badge--pending",
    "Needs Information": "status-badge--needs-information",
    Approved: "status-badge--approved",
    Rejected: "status-badge--rejected"
  };

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      const replacements = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return replacements[character];
    });
  }

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium"
    }).format(date);
  }

  function populateClassFilter() {
    storage.getData("classes").forEach((schoolClass) => {
      const option = document.createElement("option");
      option.value = schoolClass.name;
      option.textContent = schoolClass.name;
      classFilter.append(option);
    });
  }

  function updateSummary() {
    const applications = storage.getData("applications");
    const classes = storage.getData("classes");

    document.querySelector("#total-applications").textContent =
      applications.length;
    document.querySelector("#pending-applications").textContent =
      applications.filter((item) => item.status === "Pending").length;
    document.querySelector("#approved-applications").textContent =
      applications.filter((item) => item.status === "Approved").length;
    document.querySelector("#rejected-applications").textContent =
      applications.filter((item) => item.status === "Rejected").length;
    document.querySelector("#needs-info-applications").textContent =
      applications.filter((item) => item.status === "Needs Information").length;
    document.querySelector("#total-classes").textContent = classes.length;
    document.querySelector("#available-vacancies").textContent =
      classes.reduce(
        (total, schoolClass) =>
          total + storage.getAvailableVacancies(schoolClass.id),
        0
      );
  }

  function updateStatusCardStates() {
    const noTextOrClassFilter = !searchInput.value.trim() && !classFilter.value;
    statusCardButtons.forEach((button) => {
      const selectedStatus = button.dataset.statusFilter;
      const isPressed = noTextOrClassFilter &&
        (selectedStatus ? selectedStatus === statusFilter.value : !statusFilter.value);
      button.setAttribute("aria-pressed", String(isPressed));
    });
  }

  function renderClassChart() {
    const chart = document.querySelector("#class-chart");
    const classes = storage.getData("classes");
    const applications = storage.getData("applications");

    if (applications.length === 0) {
      chart.innerHTML =
        '<p class="empty-state">Class application summaries will appear here.</p>';
      return;
    }

    const counts = classes.map((schoolClass) => ({
      name: schoolClass.name,
      count: applications.filter(
        (application) =>
          application.child?.classAppliedFor === schoolClass.name
      ).length
    }));

    const maximum = Math.max(1, ...counts.map((item) => item.count));

    chart.innerHTML = counts.map((item) => {
      const width = (item.count / maximum) * 100;

      return `
        <div class="class-chart__row">
          <span class="class-chart__label">${escapeHTML(item.name)}</span>
          <span
            class="class-chart__track"
            role="img"
            aria-label="${escapeHTML(item.count)} applications"
          >
            <span class="class-chart__bar" style="width: ${width}%"></span>
          </span>
          <strong class="class-chart__count">${item.count}</strong>
        </div>
      `;
    }).join("");
  }

  function renderApplications() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedClass = classFilter.value;
    const selectedStatus = statusFilter.value;

    const filteredApplications = storage
      .getData("applications")
      .filter((application) => {
        const childName = application.child?.fullName || "";
        const reference = application.referenceNumber || "";
        const matchesSearch =
          childName.toLowerCase().includes(searchTerm) ||
          reference.toLowerCase().includes(searchTerm);
        const matchesClass =
          !selectedClass ||
          application.child?.classAppliedFor === selectedClass;
        const matchesStatus =
          !selectedStatus || application.status === selectedStatus;

        return matchesSearch && matchesClass && matchesStatus;
      })
      .sort((first, second) =>
        String(second.submittedAt || "").localeCompare(
          String(first.submittedAt || "")
        )
      );

    if (filteredApplications.length === 0) {
      applicationsTable.innerHTML = `
        <tr>
          <td colspan="6" class="empty-table-message">
            No applications match these filters.
          </td>
        </tr>
      `;
    } else {
      applicationsTable.innerHTML = filteredApplications.map((application) => {
        const status = application.status || "Pending";
        const reviewUrl =
          `application-review.html?applicationId=${encodeURIComponent(application.id)}`;

        return `
          <tr>
            <td>${escapeHTML(application.child?.fullName || "—")}</td>
            <td>${escapeHTML(application.child?.classAppliedFor || "—")}</td>
            <td>${escapeHTML(application.referenceNumber || "—")}</td>
            <td>${escapeHTML(formatDate(application.submittedAt))}</td>
            <td>
              <span class="status-badge ${statusClasses[status] || "status-badge--pending"}">
                ${escapeHTML(status)}
              </span>
            </td>
            <td><a href="${reviewUrl}">Review</a></td>
          </tr>
        `;
      }).join("");
    }

    resultCount.textContent =
      `Showing ${filteredApplications.length} of ${storage.getData("applications").length} applications.`;
    updateStatusCardStates();
  }

  populateClassFilter();
  updateSummary();
  renderClassChart();
  renderApplications();

  searchInput.addEventListener("input", renderApplications);
  classFilter.addEventListener("change", renderApplications);
  statusFilter.addEventListener("change", renderApplications);

  statusCardButtons.forEach((button) => {
    button.addEventListener("click", () => {
      searchInput.value = "";
      classFilter.value = "";
      statusFilter.value = button.dataset.statusFilter;
      renderApplications();
      document.querySelector("#admin-applications-panel").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  });

  logoutButton.addEventListener("click", () => {
    const originalLabel = logoutButton.textContent;
    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out…";

    try {
      storage.saveData("session", { parentId: null, adminId: null });
      window.location.replace("admin-login.html");
    } catch (error) {
      console.error("Administrator sign-out failed:", error);
      logoutButton.disabled = false;
      logoutButton.textContent = originalLabel;
      adminSessionMessage.textContent = "Sign-out could not be completed. Please try again.";
      adminSessionMessage.hidden = false;
    }
  });
})();
