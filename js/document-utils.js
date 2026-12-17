(() => {
  "use strict";

  const EXTENSION_TYPES = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    pdf: "application/pdf"
  };

  function detectMimeFromBase64(value) {
    if (value.startsWith("JVBERi0")) return "application/pdf";
    if (value.startsWith("iVBORw0KGgo")) return "image/png";
    if (value.startsWith("/9j/")) return "image/jpeg";
    return "";
  }

  function getExtensionMime(fileName) {
    const extension = String(fileName || "").split(".").pop().toLowerCase();
    return EXTENSION_TYPES[extension] || "";
  }

  function getMimeFromDataURL(dataURL) {
    const value = String(dataURL || "");
    const comma = value.indexOf(",");
    if (!value.startsWith("data:") || comma === -1) return "";

    const metadata = value.slice(5, comma);
    const declaredMime = metadata.split(";")[0];
    const base64 = metadata.toLowerCase().includes(";base64");
    const signatureMime = base64
      ? detectMimeFromBase64(value.slice(comma + 1))
      : "";

    return signatureMime || declaredMime;
  }

  function normalizeDataURL(dataURL, mimeType) {
    const value = String(dataURL || "");
    const match = value.match(/^data:([^;,]+)(;base64)?,/i);
    if (!match) return value;

    const detectedMime = getMimeFromDataURL(value) || mimeType || match[1];
    if (detectedMime.toLowerCase() === match[1].toLowerCase()) return value;

    return value.replace(/^data:([^;,]+)/i, `data:${detectedMime}`);
  }

  async function detectFileType(file) {
    try {
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());

      if (
        bytes.length >= 5 &&
        bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 &&
        bytes[3] === 0x46 && bytes[4] === 0x2d
      ) {
        return "application/pdf";
      }

      if (
        bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 &&
        bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d &&
        bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
      ) {
        return "image/png";
      }

      if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return "image/jpeg";
      }
    } catch (error) {
      // Use the browser's metadata and file extension when signature reading is unavailable.
    }

    if (file.type) return file.type.toLowerCase();
    return getExtensionMime(file.name);
  }

  function normalizeDocument(documentRecord) {
    const data = String(documentRecord?.data || "");
    const declaredMime = String(documentRecord?.fileType || "");
    const fileType = getMimeFromDataURL(data) || declaredMime;
    const fileName = String(documentRecord?.fileName || "Uploaded document")
      .split(/[\\/]/)
      .pop();
    const fileExtensionType = getExtensionMime(fileName);

    return {
      ...documentRecord,
      fileName,
      fileType,
      fileExtensionType,
      data: normalizeDataURL(data, fileType)
    };
  }

  function initializePreviewDialog() {
    const dialog = document.createElement("dialog");
    dialog.className = "document-preview-dialog";
    dialog.setAttribute("aria-label", "Uploaded document preview");
    dialog.innerHTML = `
      <div class="document-preview-dialog__header">
        <strong class="document-preview-dialog__title"></strong>
        <button type="button" class="button button--secondary document-preview-dialog__close" aria-label="Close preview">Close</button>
      </div>
      <div class="document-preview-dialog__body"></div>
    `;
    document.body.append(dialog);

    const closeButton = dialog.querySelector(".document-preview-dialog__close");
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      dialog.querySelector(".document-preview-dialog__body").replaceChildren();
    });

    document.addEventListener("click", (event) => {
      const link = event.target.closest("[data-document-preview]");
      if (!link) return;
      event.preventDefault();

      const mimeType = link.dataset.previewType || "";
      const title = link.dataset.previewTitle || "Uploaded document";
      const body = dialog.querySelector(".document-preview-dialog__body");
      dialog.querySelector(".document-preview-dialog__title").textContent = title;
      body.replaceChildren();

      if (mimeType.startsWith("image/")) {
        const image = document.createElement("img");
        image.src = link.dataset.previewSrc;
        image.alt = title;
        body.append(image);
      } else if (mimeType === "application/pdf") {
        const frame = document.createElement("iframe");
        frame.src = link.dataset.previewSrc;
        frame.title = title;
        body.append(frame);
      } else {
        const message = document.createElement("p");
        message.textContent = "This file type cannot be previewed here.";
        body.append(message);
      }

      if (!dialog.open) dialog.showModal();
    });
  }

  if (document.body) initializePreviewDialog();

  window.OSMS_DOCUMENT_UTILS = Object.freeze({
    detectFileType,
    getExtensionMime,
    getMimeFromDataURL,
    normalizeDataURL,
    normalizeDocument
  });
})();
