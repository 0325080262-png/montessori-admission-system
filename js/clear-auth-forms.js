(() => {
  "use strict";

  const clearSavedFormValues = () => {
    document.querySelectorAll("form[data-clear-on-pageshow]").forEach((form) => {
      form.reset();
      form.querySelectorAll("input, textarea").forEach((field) => {
        if (["button", "submit", "reset", "hidden"].includes(field.type)) return;
        if (["checkbox", "radio"].includes(field.type)) {
          field.checked = false;
        } else {
          field.value = "";
        }
      });
    });
  };

  const clearAfterBrowserRestore = () => {
    clearSavedFormValues();
    window.requestAnimationFrame(clearSavedFormValues);
    window.setTimeout(clearSavedFormValues, 100);
  };

  clearAfterBrowserRestore();
  window.addEventListener("pageshow", clearAfterBrowserRestore);
  window.addEventListener("pagehide", clearSavedFormValues);
})();
