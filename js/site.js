(() => {
  "use strict";

  const currentYear = new Date().getFullYear();

  document.querySelectorAll("[data-current-year]").forEach((yearElement) => {
    yearElement.textContent = currentYear;
  });
})();
