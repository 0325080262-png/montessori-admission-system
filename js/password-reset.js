(() => {
  "use strict";

  const form = document.querySelector("#password-reset-form");
  const messageBox = document.querySelector("#password-reset-message");

  if (!form || !messageBox) return;

  function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.hidden = false;
    messageBox.className = `form-message form-message--${type}`;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    messageBox.hidden = true;

    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const confirmation = String(formData.get("confirmPassword") || "");
    const submitButton = form.querySelector('button[type="submit"]');

    if (password !== confirmation) {
      showMessage("The passwords do not match.", "error");
      form.elements.confirmPassword.focus();
      return;
    }

    submitButton.disabled = true;

    try {
      const parents = window.OSMS_STORAGE.getData("parents");
      const parentIndex = parents.findIndex((parent) =>
        String(parent.email || "").toLowerCase() === email
      );

      if (parentIndex === -1) {
        showMessage("No parent account with that email is saved in this browser.", "error");
        return;
      }

      parents[parentIndex] = {
        ...parents[parentIndex],
        passwordHash: await window.OSMS_AUTH.hashPassword(password),
        passwordUpdatedAt: new Date().toISOString()
      };
      window.OSMS_STORAGE.saveData("parents", parents);
      form.reset();
      showMessage("Your password was updated. You can now sign in with your new password.", "success");
    } catch (error) {
      console.error("Password reset failed:", error);
      showMessage(error.message || "Your password could not be updated. Please try again.", "error");
    } finally {
      submitButton.disabled = false;
    }
  });
})();
