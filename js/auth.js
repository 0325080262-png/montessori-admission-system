(() => {
  "use strict";

  const registrationForm = document.querySelector("#parent-registration-form");
  const messageBox = document.querySelector("#registration-message");

  function bytesToBase64(bytes) {
    let binary = "";

    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });

    return window.btoa(binary);
  }

  function base64ToBytes(value) {
    const binary = window.atob(value);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    return bytes;
  }

  async function derivePasswordHash(password, salt, iterations) {
    const passwordBytes = new TextEncoder().encode(password);
    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      passwordBytes,
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const hashBits = await window.crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations,
        hash: "SHA-256"
      },
      keyMaterial,
      256
    );

    return new Uint8Array(hashBits);
  }

  async function hashPassword(password) {
    if (!window.crypto?.subtle) {
      throw new Error(
        "Password hashing is unavailable in this browser. Try a recent version of Chrome or Edge."
      );
    }

    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iterations = 120000;
    const hash = await derivePasswordHash(password, salt, iterations);

    return {
      algorithm: "PBKDF2-SHA-256",
      iterations,
      salt: bytesToBase64(salt),
      hash: bytesToBase64(hash)
    };
  }

  async function verifyPassword(password, savedPasswordHash) {
    if (
      !savedPasswordHash ||
      savedPasswordHash.algorithm !== "PBKDF2-SHA-256" ||
      !window.crypto?.subtle
    ) {
      return false;
    }

    const salt = base64ToBytes(savedPasswordHash.salt);
    const expectedHash = base64ToBytes(savedPasswordHash.hash);
    const actualHash = await derivePasswordHash(
      password,
      salt,
      savedPasswordHash.iterations
    );

    if (actualHash.length !== expectedHash.length) {
      return false;
    }

    let difference = 0;

    for (let index = 0; index < actualHash.length; index += 1) {
      difference |= actualHash[index] ^ expectedHash[index];
    }

    return difference === 0;
  }

  function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.hidden = false;
    messageBox.className = `form-message form-message--${type}`;
  }

  async function registerParent(form) {
    const formData = new FormData(form);
    const fullName = formData.get("fullName").trim();
    const email = formData.get("email").trim().toLowerCase();
    const phone = formData.get("phone").trim();
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    if (password !== confirmPassword) {
      showMessage("The passwords do not match.", "error");
      return;
    }

    const parents = window.OSMS_STORAGE.getData("parents");
    const emailAlreadyUsed = parents.some(
      (parent) => parent.email.toLowerCase() === email
    );

    if (emailAlreadyUsed) {
      showMessage("An account with that email address already exists.", "error");
      return;
    }

    const parent = {
      id: window.OSMS_STORAGE.generateUniqueId("PAR"),
      fullName,
      email,
      phone,
      passwordHash: await hashPassword(password),
      createdAt: new Date().toISOString()
    };

    parents.push(parent);
    window.OSMS_STORAGE.saveData("parents", parents);

    form.reset();
    showMessage("Account created. Taking you to sign in…", "success");

    window.setTimeout(() => {
      window.location.href = "login.html?registered=1";
    }, 1200);
  }

  if (registrationForm && messageBox) {
    registrationForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      messageBox.hidden = true;

      if (!registrationForm.reportValidity()) {
        return;
      }

      try {
        await registerParent(registrationForm);
      } catch (error) {
        console.error("Registration failed:", error);
        showMessage(
          error.message || "Registration could not be completed. Please try again.",
          "error"
        );
      }
    });
  }


    const loginForm = document.querySelector("#parent-login-form");
  const loginMessageBox = document.querySelector("#login-message");

  function showLoginMessage(message, type) {
    loginMessageBox.textContent = message;
    loginMessageBox.hidden = false;
    loginMessageBox.className = `form-message form-message--${type}`;
  }

  if (loginForm && loginMessageBox) {
    const wasRegistered =
      new URLSearchParams(window.location.search).get("registered") === "1";

    if (wasRegistered) {
      showLoginMessage("Your account was created. Please sign in.", "success");
    }

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      loginMessageBox.hidden = true;

      if (!loginForm.reportValidity()) {
        return;
      }

      const formData = new FormData(loginForm);
      const email = formData.get("email").trim().toLowerCase();
      const password = formData.get("password");

      try {
        const parents = window.OSMS_STORAGE.getData("parents");
        const parent = parents.find((item) => item.email.toLowerCase() === email);

        if (!parent || !(await verifyPassword(password, parent.passwordHash))) {
          showLoginMessage("Email or password is incorrect.", "error");
          return;
        }

        const session = window.OSMS_STORAGE.getData("session");
        window.OSMS_STORAGE.saveData("session", {
          ...session,
          parentId: parent.id,
          adminId: null
        });

        showLoginMessage("Signed in. Opening your dashboard…", "success");

        window.setTimeout(() => {
          window.location.href = "parent-dashboard.html";
        }, 800);
      } catch (error) {
        console.error("Sign-in failed:", error);
        showLoginMessage(
          error.message || "Sign-in could not be completed. Please try again.",
          "error"
        );
      }
    });
  }

  
  window.OSMS_AUTH = Object.freeze({
    hashPassword,
    verifyPassword
  });
})();