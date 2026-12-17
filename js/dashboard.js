(() => {
  "use strict";

  const storage = window.OSMS_STORAGE;
  const session = storage.getData("session");

  if (!session.parentId) {
    window.location.replace("login.html");
    return;
  }

  const parent = storage.getParentById(session.parentId);

  if (!parent) {
    storage.saveData("session", {
      parentId: null,
      adminId: null
    });
    window.location.replace("login.html");
    return;
  }

  const parentName = document.querySelector("#parent-name");
  const applicationCount = document.querySelector("#application-count");
  const pendingCount = document.querySelector("#pending-count");
  const approvedCount = document.querySelector("#approved-count");
  const applicationsTable = document.querySelector("#applications-table-body");
  const notificationsList = document.querySelector("#notifications-list");
  const markAllNotificationsButton = document.querySelector("#mark-all-notifications-read");
  const logoutButton = document.querySelector("#logout-button");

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

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium"
    }).format(date);
  }

  function getStatusClass(status) {
    const classes = {
      Pending: "status-badge--pending",
      "Needs Information": "status-badge--needs-information",
      Approved: "status-badge--approved",
      Rejected: "status-badge--rejected"
    };

    return classes[status] || "status-badge--pending";
  }

  function renderApplications() {
    const applications = storage
      .getApplicationsByParent(parent.id)
      .sort((first, second) =>
        String(second.submittedAt || "").localeCompare(
          String(first.submittedAt || "")
        )
      );

    applicationCount.textContent = applications.length;
    pendingCount.textContent = applications.filter(
      (application) => application.status === "Pending"
    ).length;
    approvedCount.textContent = applications.filter(
      (application) => application.status === "Approved"
    ).length;

    if (applications.length === 0) {
      applicationsTable.innerHTML = `
        <tr>
          <td colspan="5" class="empty-table-message">
            You have not submitted an application yet.
          </td>
        </tr>
      `;
      return;
    }

    applicationsTable.innerHTML = applications
      .map((application) => {
        const childName = application.child?.fullName || "Child";
        const className = application.child?.classAppliedFor || "—";
        const reference = application.referenceNumber || "—";
        const status = application.status || "Pending";
        const applicationId = encodeURIComponent(application.id);

        return `
          <tr>
            <td>${escapeHTML(childName)}</td>
            <td>${escapeHTML(className)}</td>
            <td>${escapeHTML(reference)}</td>
            <td>
              <span class="status-badge ${getStatusClass(status)}">
                ${escapeHTML(status)}
              </span>
            </td>
            <td>
              <a href="tracking.html?applicationId=${applicationId}">
                View
              </a>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderNotifications() {
    const notifications = window.OSMS_NOTIFICATIONS.getForParent(parent.id);
    markAllNotificationsButton.hidden = window.OSMS_NOTIFICATIONS.getUnreadCount(parent.id) === 0;

    if (notifications.length === 0) {
      notificationsList.innerHTML =
        '<p class="empty-state">You have no notifications yet.</p>';
      return;
    }

    notificationsList.innerHTML = notifications
      .map((notification) => {
        const unreadClass = notification.isRead
          ? ""
          : " notification-item--unread";

        return `
          <article class="notification-item${unreadClass}">
            <p>${escapeHTML(notification.message)}</p>
            <time datetime="${escapeHTML(notification.createdAt)}">
              ${escapeHTML(formatDate(notification.createdAt))}
            </time>
            ${notification.isRead ? "" : `<button class="notification-mark-read" type="button" data-mark-read="${escapeHTML(notification.id)}">Mark as read</button>`}
          </article>
        `;
      })
      .join("");
  }

  parentName.textContent = parent.fullName;
  renderApplications();
  renderNotifications();

  logoutButton.addEventListener("click", () => {
    storage.saveData("session", {
      parentId: null,
      adminId: null
    });

    window.location.href = "login.html";
  });

  notificationsList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-mark-read]");
    if (!button) return;
    window.OSMS_NOTIFICATIONS.markRead(button.dataset.markRead, parent.id);
    renderNotifications();
  });

  markAllNotificationsButton.addEventListener("click", () => {
    window.OSMS_NOTIFICATIONS.markAllRead(parent.id);
    renderNotifications();
  });
})();
