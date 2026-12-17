(() => {
  "use strict";

  const storage = window.OSMS_STORAGE;
  const session = storage.getData("session");
  const admin = storage.getData("admin");

  if (!session.adminId || !admin || session.adminId !== admin.id) {
    window.location.replace("admin-login.html");
    return;
  }

  const applicationId = new URLSearchParams(window.location.search)
    .get("applicationId");
  let application = applicationId
    ? storage.getApplicationById(applicationId)
    : null;

  const content = document.querySelector("#review-content");
  const errorMessage = document.querySelector("#review-error");
  const messageBox = document.querySelector("#review-message");
  const remarksInput = document.querySelector("#admin-remarks");

  if (!application) {
    errorMessage.hidden = false;
    return;
  }

  const statusClasses = {
    Pending: "status-badge--pending",
    "Needs Information": "status-badge--needs-information",
    Approved: "status-badge--approved",
    Rejected: "status-badge--rejected"
  };

  function setText(id, value) {
    document.querySelector(`#${id}`).textContent = value || "—";
  }

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  }

  function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.hidden = false;
    messageBox.className = `form-message form-message--${type}`;
  }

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

  function renderDocuments() {
    const list = document.querySelector("#review-documents");
    const documents = application.documents || [];

    if (documents.length === 0) {
      list.innerHTML = "<li>No documents were uploaded.</li>";
      return;
    }

    list.innerHTML = documents.map((storedDocument) => {
      const document = window.OSMS_DOCUMENT_UTILS.normalizeDocument(storedDocument);
      const fileName = escapeHTML(document.fileName);
      const fileType = escapeHTML(document.fileType);
      const data = escapeHTML(document.data);

      const imageType = document.fileType.startsWith("image/")
        ? document.fileType.slice(6).toUpperCase()
        : "";
      const hasTypeMismatch = document.fileExtensionType &&
        document.fileExtensionType !== document.fileType;
      const previewLabel = document.fileType === "application/pdf"
        ? "Preview PDF"
        : imageType ? `Preview ${imageType}` : "Preview document";
      const preview = hasTypeMismatch
        ? `<span role="note">File type mismatch: the filename ends in .${escapeHTML(document.fileName.split(".").pop())}, but the file contents are ${escapeHTML(document.fileType === "application/pdf" ? "PDF" : document.fileType)}. Please request a correct upload.</span>`
        : imageType
        ? `<a class="review-document-preview-link" href="#document-preview" data-document-preview data-preview-src="${data}" data-preview-type="${fileType}" data-preview-title="${fileName}" aria-label="Preview ${imageType} image: ${fileName}"><img class="review-document-preview" src="${data}" alt="Preview of ${fileName}"><span>${previewLabel}</span></a>`
        : `<a href="#document-preview" data-document-preview data-preview-src="${data}" data-preview-type="${fileType}" data-preview-title="${fileName}">${previewLabel}</a>`;

      return `
        <li class="review-document">
          <span>
            <strong>${escapeHTML(document.type)}</strong>
            <span>${fileName}</span>
          </span>
          ${preview}
        </li>
      `;
    }).join("");
  }

  function renderApplication() {
    setText("review-reference", application.referenceNumber);
    setText("review-child-name", application.child?.fullName);
    setText("review-child-dob", application.child?.dateOfBirth);
    setText("review-child-gender", application.child?.gender);
    setText("review-child-class", application.child?.classAppliedFor);
    setText("review-child-address", application.child?.address);

    setText("review-guardian-name", application.guardian?.fullName);
    setText("review-guardian-relationship", application.guardian?.relationship);
    setText("review-guardian-phone", application.guardian?.phone);
    setText("review-guardian-email", application.guardian?.email);
    setText("review-guardian-address", application.guardian?.address);

    setText("review-medical-conditions", application.medical?.conditions);
    setText("review-medical-allergies", application.medical?.allergies);
    setText("review-medical-other", application.medical?.otherInformation);

    setText("review-previous-school", application.previousSchool?.schoolName);
    setText("review-previous-class", application.previousSchool?.previousClass);
    setText(
      "review-academic-info",
      application.previousSchool?.academicInformation
    );

    const submitted = document.querySelector("#review-submitted");
    submitted.dateTime = application.submittedAt || "";
    submitted.textContent = formatDate(application.submittedAt);

    const status = document.querySelector("#review-status");
    status.textContent = application.status || "Pending";
    status.className =
      `status-badge ${statusClasses[application.status] || "status-badge--pending"}`;

    renderDocuments();
    content.hidden = false;
  }

  function saveDecision(nextStatus) {
    application = storage.getApplicationById(applicationId);

    if (!application) {
      showMessage("This application is no longer available.", "error");
      return;
    }

    const remarks = remarksInput.value.trim();

    if (
      (nextStatus === "Rejected" || nextStatus === "Needs Information") &&
      !remarks
    ) {
      showMessage(
        "Please enter a reason or explain what information is required.",
        "error"
      );
      remarksInput.focus();
      return;
    }

    if (nextStatus === "Approved") {
      const schoolClass = storage
        .getData("classes")
        .find((item) => item.name === application.child?.classAppliedFor);

      if (!schoolClass || schoolClass.admissionOpen === false) {
        showMessage("This class is closed for admission.", "error");
        return;
      }

      if (application.status !== "Approved" &&
          storage.getAvailableVacancies(schoolClass.id) < 1) {
        showMessage("This class has no available vacancies.", "error");
        return;
      }
    }

    const now = new Date().toISOString();

    application.status = nextStatus;
    application.updatedAt = now;
    application.decisionAt =
      nextStatus === "Needs Information" ? null : now;

    if (nextStatus === "Needs Information") {
      application.additionalInformationRequest = remarks;
      application.adminRemarks = "";
    } else {
      application.additionalInformationRequest = "";
      application.adminRemarks = remarks;
    }

    if (!storage.updateData("applications", application)) {
      showMessage("The application could not be updated.", "error");
      return;
    }

    const notificationMessages = {
      Approved: `The application ${application.referenceNumber} has been approved.`,
      Rejected: `The application ${application.referenceNumber} has been rejected.`,
      "Needs Information":
        `More information is required for application ${application.referenceNumber}.`
    };

    try {
      storage.createNotification({
        parentId: application.parentId,
        applicationId: application.id,
        message: notificationMessages[nextStatus]
      });
    } catch (error) {
      console.error("Could not save the parent notification:", error);
    }

    remarksInput.value = "";
    renderApplication();
    showMessage(`Application status updated to ${nextStatus}.`, "success");
  }

  document.querySelector("#approve-application").addEventListener(
    "click",
    () => saveDecision("Approved")
  );
  document.querySelector("#request-information").addEventListener(
    "click",
    () => saveDecision("Needs Information")
  );
  document.querySelector("#reject-application").addEventListener(
    "click",
    () => saveDecision("Rejected")
  );

  renderApplication();
})();
