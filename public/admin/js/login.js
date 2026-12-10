(function () {
  "use strict";

  var form = document.getElementById("loginForm");
  var loginBtn = document.getElementById("loginBtn");
  var loginAlert = document.getElementById("loginAlert");

  function showAlert(msg) {
    loginAlert.textContent = msg;
    loginAlert.classList.add("show");
  }

  function hideAlert() {
    loginAlert.classList.remove("show");
  }

  // If already logged in, skip straight to dashboard.
  fetch("/api/auth/me", { credentials: "include" }).then(function (res) {
    if (res.ok) window.location.href = "dashboard.html";
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideAlert();

    var email = document.getElementById("email").value.trim();
    var password = document.getElementById("password").value;

    if (!email || !password) {
      showAlert("Please enter both email and password.");
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in…";

    fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    })
      .then(function (res) {
        return res.json().then(function (body) {
          if (!res.ok) throw new Error(body.error || "Login failed.");
          return body;
        });
      })
      .then(function () {
        window.location.href = "dashboard.html";
      })
      .catch(function (err) {
        showAlert(err.message || "Login failed. Please check your credentials.");
      })
      .finally(function () {
        loginBtn.disabled = false;
        loginBtn.textContent = "Sign In";
      });
  });
})();
