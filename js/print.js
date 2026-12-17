(() => {
  "use strict";

  document.addEventListener("click", (event) => {
    const printButton = event.target.closest("[data-print-page]");
    if (!printButton) return;

    if (typeof window.print === "function") {
      const printTarget = printButton.dataset.printTarget;
      const previousTitle = document.title;

      if (printTarget) document.body.dataset.printTarget = printTarget;
      document.title = printTarget === "admission-letter"
        ? "Admission Letter"
        : printTarget === "application-print-document"
          ? "Admission Application"
          : "Application Review";

      const clearPrintTarget = () => {
        delete document.body.dataset.printTarget;
        document.title = previousTitle;
        window.removeEventListener("afterprint", clearPrintTarget);
      };

      window.addEventListener("afterprint", clearPrintTarget);
      window.print();
    }
  });
})();
