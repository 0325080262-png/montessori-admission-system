(() => {
  "use strict";

  const storage = window.OSMS_STORAGE;
  const session = storage.getData("session");
  const content = document.querySelector("#tracking-content");
  const errorMessage = document.querySelector("#tracking-error");

  if (!session.parentId) {
    window.location.replace("login.html");
    return;
  }

  const applicationId = new URLSearchParams(window.location.search)
    .get("applicationId");
  const application = applicationId
    ? storage.getApplicationById(applicationId)
    : null;

  if (!application || application.parentId !== session.parentId) {
    errorMessage.hidden = false;
    return;
  }

  window.addEventListener("storage", (event) => {
    if (event.key === "osms_applications") window.location.reload();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) window.location.reload();
  });

  const statusClasses = {
    Pending: "status-badge--pending",
    "Needs Information": "status-badge--needs-information",
    Approved: "status-badge--approved",
    Rejected: "status-badge--rejected"
  };

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "long"
    }).format(date);
  }

  document.querySelector("#tracking-reference").textContent =
    application.referenceNumber || "Reference not available";

  const statusBadge = document.querySelector("#tracking-status");
  statusBadge.textContent = application.status || "Pending";
  statusBadge.classList.add(
    statusClasses[application.status] || "status-badge--pending"
  );

  document.querySelector("#tracking-child").textContent =
    application.child?.fullName || "—";
  document.querySelector("#tracking-class").textContent =
    application.child?.classAppliedFor || "—";
  document.querySelector("#tracking-date").textContent =
    formatDate(application.submittedAt);

  const printValues = {
    "print-reference": application.referenceNumber,
    "print-child-name": application.child?.fullName,
    "print-child-dob": application.child?.dateOfBirth,
    "print-child-gender": application.child?.gender,
    "print-child-class": application.child?.classAppliedFor,
    "print-child-address": application.child?.address,
    "print-guardian-name": application.guardian?.fullName,
    "print-guardian-relationship": application.guardian?.relationship,
    "print-guardian-phone": application.guardian?.phone,
    "print-guardian-email": application.guardian?.email,
    "print-guardian-address": application.guardian?.address,
    "print-medical-conditions": application.medical?.conditions,
    "print-medical-allergies": application.medical?.allergies,
    "print-medical-other": application.medical?.otherInformation,
    "print-previous-school": application.previousSchool?.schoolName,
    "print-previous-class": application.previousSchool?.previousClass,
    "print-academic-information": application.previousSchool?.academicInformation
  };

  Object.entries(printValues).forEach(([elementId, value]) => {
    document.querySelector(`#${elementId}`).textContent = value || "—";
  });

  const submittedDate = document.querySelector("#print-submitted-date");
  submittedDate.dateTime = application.submittedAt || "";
  submittedDate.textContent = formatDate(application.submittedAt);

  const documentsList = document.querySelector("#print-documents");
  const documents = application.documents || [];

  if (documents.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No supporting documents were uploaded.";
    documentsList.append(item);
  } else {
    documents.forEach((storedFile) => {
      const file = window.OSMS_DOCUMENT_UTILS.normalizeDocument(storedFile);
      const item = document.createElement("li");
      item.textContent = `${file.type || "Supporting document"}: ${file.fileName || "Uploaded file"}`;
      documentsList.append(item);
    });
  }

  if (application.status === "Approved") {
    document.querySelector("#print-admission-letter").hidden = false;
    document.querySelector("#admission-letter").hidden = false;
    document.querySelector("#admission-letter-school").textContent =
      window.OSMS_CONFIG.school.name;
    document.querySelector("#admission-letter-date").textContent =
      formatDate(application.decisionAt || application.updatedAt);
    document.querySelector("#admission-letter-guardian").textContent =
      application.guardian?.fullName || "Parent or Guardian";
    document.querySelector("#admission-letter-child").textContent =
      application.child?.fullName || "the applicant";
    document.querySelector("#admission-letter-class").textContent =
      application.child?.classAppliedFor || "the applied class";
    document.querySelector("#admission-letter-year").textContent =
      window.OSMS_CONFIG.school.admissionYear;
    document.querySelector("#admission-letter-reference").textContent =
      application.referenceNumber || "—";
  }

  const stages = document.querySelectorAll("#progress-steps li");
  const isDecisionMade = ["Approved", "Rejected"].includes(application.status);

  stages[0].classList.add("is-complete");

  if (isDecisionMade) {
    stages[1].classList.add("is-complete");
    stages[2].classList.add("is-complete");
  } else {
    stages[1].classList.add("is-current");
  }

  if (application.status === "Needs Information") {
    stages[1].querySelector("span").textContent =
      "The school needs additional information before continuing its review.";
  }

  if (isDecisionMade) {
    stages[2].querySelector("span").textContent =
      application.status === "Approved"
        ? "The application has been approved."
        : "The application has been rejected.";
  }

  const remarks =
    application.additionalInformationRequest ||
    application.adminRemarks ||
    "";

  if (remarks) {
    const remarksPanel = document.querySelector("#remarks-panel");
    const remarksHeading = document.querySelector("#remarks-heading");

    remarksHeading.textContent =
      application.status === "Needs Information"
        ? "Information requested"
        : application.status === "Rejected"
          ? "Reason for rejection"
          : "Administrator remarks";

    document.querySelector("#remarks-text").textContent = remarks;
    remarksPanel.hidden = false;
  }

  content.hidden = false;
})();
