(function () {
  "use strict";

  var form = document.getElementById("enquiryForm");
  var submitBtn = document.getElementById("submitBtn");
  var formAlert = document.getElementById("formAlert");
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var phoneRe = /^[0-9+\-()\s]{7,20}$/;

  function setInvalid(fieldName, invalid) {
    var el = form.querySelector('[data-field="' + fieldName + '"]');
    el.classList.toggle("invalid", invalid);
  }

  function showAlert(msg) {
    formAlert.textContent = msg;
    formAlert.classList.add("show");
  }

  function hideAlert() {
    formAlert.classList.remove("show");
  }

  function validate() {
    var ok = true;
    var fullName = document.getElementById("fullName").value.trim();
    var email = document.getElementById("email").value.trim();
    var phone = document.getElementById("phone").value.trim();
    var company = document.getElementById("company").value.trim();
    var service = document.getElementById("service").value;
    var message = document.getElementById("message").value.trim();

    var checks = [
      ["fullName", fullName.length >= 2],
      ["email", emailRe.test(email)],
      ["phone", phoneRe.test(phone)],
      ["company", company.length >= 2],
      ["service", service !== ""],
      ["message", message.length >= 10],
    ];
    checks.forEach(function (c) {
      setInvalid(c[0], !c[1]);
      if (!c[1]) ok = false;
    });
    return ok ? { fullName, email, phone, company, service, message } : null;
  }

  ["fullName", "email", "phone", "company", "service", "message"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
      var field = form.querySelector('[data-field="' + id + '"]');
      if (field.classList.contains("invalid")) field.classList.remove("invalid");
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideAlert();
    var data = validate();
    if (!data) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting…";

    fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then(function (res) {
        if (!res.ok) {
          return res.json().then(function (body) {
            throw new Error(body.error || "Something went wrong. Please try again.");
          });
        }
        return res.json();
      })
      .then(function () {
        document.getElementById("formScreen").style.display = "none";
        document.getElementById("successScreen").classList.add("active");
      })
      .catch(function (err) {
        showAlert(err.message || "Something went wrong. Please try again.");
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Enquiry";
      });
  });
})();
