(() => {
  "use strict";

  const form = document.querySelector("#admission-application-form");
  const checklist = document.querySelector("#selected-documents");
  const config = window.OSMS_CONFIG?.documents;

  const selectedDocuments = new Map();
  const pendingReads = new Map();
  const fileErrors = new Map();

  const documentLabels = {
    passportPhoto: "Passport Photograph",
    birthCertificate: "Birth Certificate",
    immunizationRecord: "Immunization Record",
    medicalReport: "Medical Report",
    previousSchoolReport: "Previous School Report"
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

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.addEventListener("load", () => resolve(reader.result));
      reader.addEventListener("error", () => {
        reject(new Error(`Could not read ${file.name}. Please try again.`));
      });

      reader.readAsDataURL(file);
    });
  }

  function renderChecklist() {
    if (!form || !checklist) return;

    const inputs = [...form.querySelectorAll(".document-input")];

    checklist.innerHTML = inputs.map((input) => {
      const label = documentLabels[input.name] || input.name;
      const document = selectedDocuments.get(input.name);
      const error = fileErrors.get(input.name);
      const requiredText = input.required ? "Required" : "Optional";

      let detail = `${requiredText} — not uploaded`;
      let preview = "";

      if (error) {
        detail = error;
      } else if (document) {
        const previewDocument = window.OSMS_DOCUMENT_UTILS.normalizeDocument(document);
        detail = `Uploaded — ${escapeHTML(previewDocument.fileName)}`;

        if (previewDocument.fileType.startsWith("image/")) {
          const imageType = previewDocument.fileType.slice(6).toUpperCase();
          preview = `
            <a class="document-preview-link"
               href="#document-preview"
               data-document-preview data-preview-src="${escapeHTML(previewDocument.data)}"
               data-preview-type="${escapeHTML(previewDocument.fileType)}"
               data-preview-title="${escapeHTML(previewDocument.fileName)}"
               aria-label="Preview ${escapeHTML(imageType)} image: ${escapeHTML(document.fileName)}">
              <img class="document-preview"
                   src="${escapeHTML(previewDocument.data)}"
                   alt="Preview of ${escapeHTML(previewDocument.fileName)}">
              <span>Preview ${escapeHTML(imageType)}</span>
            </a>
          `;
        } else {
          const previewLabel = previewDocument.fileType === "application/pdf"
            ? "Preview PDF"
            : "Preview document";
          preview = `
            <a href="#document-preview" data-document-preview
               data-preview-src="${escapeHTML(previewDocument.data)}"
               data-preview-type="${escapeHTML(previewDocument.fileType)}"
               data-preview-title="${escapeHTML(previewDocument.fileName)}">
              ${previewLabel}
            </a>
          `;
        }
      }

      return `
        <li class="document-checklist-item">
          <span>
            <strong>${escapeHTML(label)}</strong>
            <span class="document-checklist-item__detail">${detail}</span>
          </span>
          ${preview}
        </li>
      `;
    }).join("");
  }

  async function handleFileChange(input) {
    const file = input.files[0];

    selectedDocuments.delete(input.name);
    pendingReads.delete(input.name);
    fileErrors.delete(input.name);
    input.setCustomValidity("");

    if (!file) {
      renderChecklist();
      return;
    }

    const allowedTypes = config?.allowedTypes || [];
    const fileType = await window.OSMS_DOCUMENT_UTILS.detectFileType(file);
    if (input.files[0] !== file) return;
    const extensionType = window.OSMS_DOCUMENT_UTILS.getExtensionMime(file.name);
    const maxSize = config?.maxFileSizeBytes || 300 * 1024;

    if (extensionType && extensionType !== fileType) {
      const actualType = fileType === "application/pdf" ? "PDF" : "image";
      const message = `This file is named ${file.name.split(".").pop().toUpperCase()} but its contents are ${actualType}. Please choose the matching file.`;
      fileErrors.set(input.name, message);
      input.value = "";
      input.setCustomValidity(message);
      renderChecklist();
      input.reportValidity();
      return;
    }

    if (!allowedTypes.includes(fileType)) {
      const message = "Choose a JPG, PNG, or PDF file.";
      fileErrors.set(input.name, message);
      input.value = "";
      input.setCustomValidity(message);
      renderChecklist();
      input.reportValidity();
      return;
    }

    if (file.size > maxSize) {
      const message = "This file is too large. Each file must be under 300 KB.";
      fileErrors.set(input.name, message);
      input.value = "";
      input.setCustomValidity(message);
      renderChecklist();
      input.reportValidity();
      return;
    }

    const readPromise = readFileAsDataURL(file);
    pendingReads.set(input.name, readPromise);
    renderChecklist();

    try {
      const dataURL = await readPromise;

      // Ignore an older read if the parent selected a different file meanwhile.
      if (pendingReads.get(input.name) !== readPromise) return;

      selectedDocuments.set(input.name, {
        id: window.OSMS_STORAGE.generateUniqueId("DOC"),
        type: documentLabels[input.name],
        fileName: file.name,
        fileType,
        fileSize: file.size,
        data: window.OSMS_DOCUMENT_UTILS.normalizeDataURL(dataURL, fileType)
      });
    } catch (error) {
      if (pendingReads.get(input.name) === readPromise) {
        fileErrors.set(input.name, error.message);
        input.value = "";
      }
    } finally {
      if (pendingReads.get(input.name) === readPromise) {
        pendingReads.delete(input.name);
        renderChecklist();
      }
    }
  }

  if (form && checklist) {
    form.querySelectorAll(".document-input").forEach((input) => {
      input.addEventListener("change", () => handleFileChange(input));
    });

    renderChecklist();
  }

  window.OSMS_DOCUMENTS = Object.freeze({
    async getDocuments() {
      await Promise.all(pendingReads.values());
      return [...selectedDocuments.values()];
    },

    hasRequiredDocuments() {
      if (!form || !config) return false;

      return [...form.querySelectorAll(".document-input[required]")].every(
        (input) => selectedDocuments.has(input.name)
      );
    }
  });
})();
