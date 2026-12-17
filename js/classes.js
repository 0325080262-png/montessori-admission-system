(() => {
  "use strict";

  const storage = window.OSMS_STORAGE;
  const session = storage.getData("session");
  const admin = storage.getData("admin");

  if (!session.adminId || !admin || session.adminId !== admin.id) {
    window.location.replace("admin-login.html");
    return;
  }

  const form = document.querySelector("#class-form");
  const tableBody = document.querySelector("#class-table-body");
  const message = document.querySelector("#class-message");
  const logoutButton = document.querySelector("#admin-logout-button");
  const adminSessionMessage = document.querySelector("#admin-session-message");
  const nameInput = document.querySelector("#class-name");
  const categoryInput = document.querySelector("#class-category");
  const capacityInput = document.querySelector("#class-capacity");
  const openInput = document.querySelector("#class-admission-open");
  const idInput = document.querySelector("#class-id");
  const submitButton = document.querySelector("#class-submit-button");
  const cancelButton = document.querySelector("#class-cancel-edit");

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function showMessage(text, type) {
    message.textContent = text;
    message.hidden = false;
    message.className = `form-message form-message--${type}`;
  }

  function resetForm() {
    form.reset();
    idInput.value = "";
    openInput.checked = true;
    document.querySelector("#class-form-title").textContent = "Add a class";
    submitButton.textContent = "Add class";
    cancelButton.hidden = true;
  }

  function renderClasses() {
    const classes = storage.getData("classes");
    const applications = storage.getData("applications");

    if (classes.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" class="empty-table-message">No classes have been added.</td></tr>';
    } else {
      tableBody.innerHTML = classes.map((schoolClass) => {
        const approved = storage.getApprovedCountByClass(schoolClass.name);
        const vacancies = storage.getAvailableVacancies(schoolClass.id);
        const hasApplications = applications.some(
          (application) => application.child?.classAppliedFor === schoolClass.name
        );
        const admissionStatus = schoolClass.admissionOpen === false
          ? '<span class="status-badge status-badge--rejected">Closed</span>'
          : '<span class="status-badge status-badge--approved">Open</span>';

        return `
          <tr>
            <td>${escapeHTML(schoolClass.name)}</td>
            <td>${escapeHTML(schoolClass.category)}</td>
            <td>${escapeHTML(schoolClass.capacity)}</td>
            <td>${approved}</td>
            <td>${vacancies}</td>
            <td>${admissionStatus}</td>
            <td class="class-actions">
              <button class="button button--secondary class-action-button" type="button" data-action="edit" data-id="${escapeHTML(schoolClass.id)}">Edit</button>
              <button class="button button--secondary class-action-button" type="button" data-action="delete" data-id="${escapeHTML(schoolClass.id)}" ${hasApplications ? "disabled title=\"This class has applications and cannot be deleted.\"" : ""}>Delete</button>
            </td>
          </tr>
        `;
      }).join("");
    }

    document.querySelector("#class-count").textContent = `${classes.length} ${classes.length === 1 ? "class" : "classes"} configured.`;
  }

  function editClass(classId) {
    const schoolClass = storage.getClassById(classId);
    if (!schoolClass) return;

    idInput.value = schoolClass.id;
    nameInput.value = schoolClass.name;
    categoryInput.value = schoolClass.category;
    capacityInput.value = schoolClass.capacity;
    openInput.checked = schoolClass.admissionOpen !== false;
    document.querySelector("#class-form-title").textContent = `Edit ${schoolClass.name}`;
    submitButton.textContent = "Save changes";
    cancelButton.hidden = false;
    message.hidden = true;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    nameInput.focus({ preventScroll: true });
  }

  function deleteClass(classId) {
    const schoolClass = storage.getClassById(classId);
    if (!schoolClass) return;

    const hasApplications = storage.getData("applications").some(
      (application) => application.child?.classAppliedFor === schoolClass.name
    );

    if (hasApplications) {
      showMessage("This class has applications and cannot be deleted. You can close admissions instead.", "error");
      return;
    }

    if (!window.confirm(`Delete ${schoolClass.name}?`)) return;

    const classes = storage.getData("classes").filter((item) => item.id !== classId);
    storage.saveData("classes", classes);
    if (idInput.value === classId) resetForm();
    renderClasses();
    showMessage(`${schoolClass.name} was deleted.`, "success");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.hidden = true;
    if (!form.reportValidity()) return;

    const classes = storage.getData("classes");
    const classId = idInput.value;
    const name = nameInput.value.trim();
    const category = categoryInput.value;
    const capacity = Number(capacityInput.value);

    if (classes.some((item) => item.id !== classId && item.name.toLowerCase() === name.toLowerCase())) {
      showMessage("A class with that name already exists.", "error");
      nameInput.focus();
      return;
    }

    const classData = {
      id: classId || storage.generateUniqueId("CLS"),
      name,
      category,
      capacity,
      admissionOpen: openInput.checked
    };

    if (classId) {
      const index = classes.findIndex((item) => item.id === classId);
      if (index === -1) {
        showMessage("This class could not be found. Refresh the page and try again.", "error");
        resetForm();
        renderClasses();
        return;
      }
      const previousName = classes[index].name;
      classes[index] = classData;

      if (previousName !== name) {
        const applications = storage.getData("applications");
        let changedApplications = false;
        applications.forEach((application) => {
          if (application.child?.classAppliedFor === previousName) {
            application.child.classAppliedFor = name;
            changedApplications = true;
          }
        });
        if (changedApplications) storage.saveData("applications", applications);
      }
    } else {
      classes.push(classData);
    }

    storage.saveData("classes", classes);
    resetForm();
    renderClasses();
    showMessage(classId ? "Class details updated." : `${name} was added.`, "success");
  });

  tableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "edit") editClass(button.dataset.id);
    if (button.dataset.action === "delete") deleteClass(button.dataset.id);
  });

  cancelButton.addEventListener("click", () => {
    resetForm();
    message.hidden = true;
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

  renderClasses();
})();
