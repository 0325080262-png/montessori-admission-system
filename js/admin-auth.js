(() => {
  "use strict";

  const form = document.querySelector("#admin-login-form");
  const messageBox = document.querySelector("#admin-login-message");

  if (!form || !messageBox) return;

  const storage = window.OSMS_STORAGE;

  form.querySelectorAll("input[readonly]").forEach((input) => {
    input.addEventListener("focus", () => input.removeAttribute("readonly"), {
      once: true
    });
  });

  // Demo credentials only. This is not production authentication.
  const DEMO_USERNAME = "admin";
  const DEMO_PASSWORD = "KMS-Admin-2026!";

  function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.hidden = false;
    messageBox.className = `form-message form-message--${type}`;
  }

  async function getAdminAccount() {
    let admin = storage.getData("admin");

    if (!admin) {
      admin = {
        id: storage.generateUniqueId("ADM"),
        username: DEMO_USERNAME,
        role: "administrator",
        passwordHash: await window.OSMS_AUTH.hashPassword(DEMO_PASSWORD)
      };

      storage.saveData("admin", admin);
    }

    return admin;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    messageBox.hidden = true;

    if (!form.reportValidity()) return;

    const submitButton = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    const username = formData.get("username").trim().toLowerCase();
    const password = formData.get("password");

    submitButton.disabled = true;

    try {
      const admin = await getAdminAccount();
      const usernameMatches =
        admin.username.toLowerCase() === username;
      const passwordMatches = await window.OSMS_AUTH.verifyPassword(
        password,
        admin.passwordHash
      );

      if (!usernameMatches || !passwordMatches) {
        showMessage("Username or password is incorrect.", "error");
        return;
      }

      storage.saveData("session", {
        parentId: null,
        adminId: admin.id
      });

      showMessage("Signed in. Opening the administrator dashboard…", "success");

      window.setTimeout(() => {
        window.location.href = "admin-dashboard.html";
      }, 800);
    } catch (error) {
      console.error("Administrator sign-in failed:", error);
      showMessage(
        error.message || "Sign-in could not be completed. Please try again.",
        "error"
      );
    } finally {
      submitButton.disabled = false;
    }
  });
})();
