(() => {
  "use strict";

  const form = document.querySelector("#admission-application-form");

  if (!form) return;

  const storage = window.OSMS_STORAGE;
  const messageBox = document.querySelector("#application-message");
  const classSelect = document.querySelector("#class-applied-for");
  const submitButton = form.querySelector('button[type="submit"]');
  const session = storage.getData("session");

  if (!session.parentId) {
    window.location.replace("login.html");
    return;
  }

  const parent = storage.getParentById(session.parentId);

  if (!parent) {
    storage.saveData("session", { parentId: null, adminId: null });
    window.location.replace("login.html");
    return;
  }

  function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.hidden = false;
    messageBox.className = `form-message form-message--${type}`;
  }

  function fieldValue(name) {
    return String(new FormData(form).get(name) || "").trim();
  }

  function populateClasses() {
    const schoolClasses = storage.getData("classes");

    schoolClasses.forEach((schoolClass) => {
      const option = document.createElement("option");
      option.value = schoolClass.name;
      option.textContent = schoolClass.name;

      if (schoolClass.admissionOpen === false) {
        option.textContent += " — Admissions closed";
        option.disabled = true;
      }

      classSelect.append(option);
    });
  }

  function fillParentDetails() {
    form.elements.guardianFullName.value = parent.fullName || "";
    form.elements.guardianEmail.value = parent.email || "";
    form.elements.guardianPhone.value = parent.phone || "";
  }

  function isDuplicateApplication(childName, dateOfBirth, className) {
    const normalizedName = childName.toLowerCase();

    return storage.getApplicationsByParent(parent.id).some((application) => {
      const sameChild =
        application.child?.fullName?.trim().toLowerCase() === normalizedName;
      const sameBirthDate = application.child?.dateOfBirth === dateOfBirth;
      const sameClass = application.child?.classAppliedFor === className;
      const canStillBeProcessed = application.status !== "Rejected";

      return sameChild && sameBirthDate && sameClass && canStillBeProcessed;
    });
  }

  async function submitApplication() {
    const childName = fieldValue("childFullName");
    const dateOfBirth = fieldValue("dateOfBirth");
    const className = fieldValue("classAppliedFor");

    if (isDuplicateApplication(childName, dateOfBirth, className)) {
      showMessage(
        "An active application already exists for this child, birth date, and class.",
        "error"
      );
      return;
    }

    const schoolClass = storage
      .getData("classes")
      .find((item) => item.name === className);

    if (!schoolClass || schoolClass.admissionOpen === false) {
      showMessage("Admission is closed for the selected class.", "error");
      return;
    }

    if (!window.OSMS_DOCUMENTS.hasRequiredDocuments()) {
      showMessage("Please upload all required documents.", "error");
      return;
    }

    const documents = await window.OSMS_DOCUMENTS.getDocuments();
    const now = new Date().toISOString();

    const application = {
      id: storage.generateUniqueId("APP"),
      referenceNumber: storage.generateApplicationReference(),
      parentId: parent.id,

      child: {
        fullName: childName,
        dateOfBirth,
        gender: fieldValue("gender"),
        address: fieldValue("childAddress"),
        classAppliedFor: className
      },

      guardian: {
        fullName: fieldValue("guardianFullName"),
        phone: fieldValue("guardianPhone"),
        email: fieldValue("guardianEmail").toLowerCase(),
        address: fieldValue("guardianAddress"),
        relationship: fieldValue("relationship")
      },

      medical: {
        conditions: fieldValue("medicalConditions"),
        allergies: fieldValue("allergies"),
        otherInformation: fieldValue("medicalOther")
      },

      previousSchool: {
        schoolName: fieldValue("previousSchool"),
        previousClass: fieldValue("previousClass"),
        academicInformation: fieldValue("academicInformation")
      },

      documents,
      status: "Pending",
      adminRemarks: "",
      submittedAt: now,
      updatedAt: now,
      decisionAt: null
    };

    const applications = storage.getData("applications");
    applications.push(application);
    storage.saveData("applications", applications);

    try {
      storage.createNotification({
        parentId: parent.id,
        applicationId: application.id,
        message: `Application ${application.referenceNumber} for ${childName} was submitted.`
      });
    } catch (error) {
      // The application is saved even if notification storage is full.
      console.error("Could not save the confirmation notification:", error);
    }

    showMessage(
      `Application submitted. Your reference number is ${application.referenceNumber}. Opening tracking…`,
      "success"
    );

    window.setTimeout(() => {
      window.location.href =
        `tracking.html?applicationId=${encodeURIComponent(application.id)}`;
    }, 1800);
  }

  populateClasses();
  fillParentDetails();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    messageBox.hidden = true;

    if (!form.reportValidity()) {
      return;
    }

    submitButton.disabled = true;

    try {
      await submitApplication();
    } catch (error) {
      console.error("Application submission failed:", error);
      showMessage(
        error.message || "The application could not be submitted. Please try again.",
        "error"
      );
    } finally {
      submitButton.disabled = false;
    }
  });
})();