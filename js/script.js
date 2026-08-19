// Big Heart Community — shared behaviour
(function () {
  "use strict";

  /* Theme toggle (session-only, no storage APIs — respects system preference on load) */
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.setAttribute("data-theme", prefersDark ? "dark" : "light");

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      toggle.setAttribute("aria-pressed", String(next === "dark"));
    });
  }

  /* Mobile nav */
  var navToggle = document.querySelector(".nav-toggle");
  var navLinks = document.querySelector(".nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      var isOpen = navLinks.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
    navLinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { navLinks.classList.remove("is-open"); });
    });
  }

  /* Animated stat counters, once, on scroll into view */
  var stats = document.querySelectorAll("[data-count]");
  if (stats.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseInt(el.getAttribute("data-count"), 10) || 0;
        var duration = 1200;
        var start = null;
        function step(ts) {
          if (!start) start = ts;
          var progress = Math.min((ts - start) / duration, 1);
          el.textContent = Math.floor(progress * target).toLocaleString() + (el.getAttribute("data-suffix") || "");
          if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        io.unobserve(el);
      });
    }, { threshold: 0.4 });
    stats.forEach(function (el) { io.observe(el); });
  }

  /* Donate page: tabs (donation type) */
  var tabs = document.querySelectorAll(".tab-btn");
  var panels = document.querySelectorAll("[data-panel]");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.setAttribute("aria-selected", "false"); });
      tab.setAttribute("aria-selected", "true");
      var target = tab.getAttribute("data-tab");
      panels.forEach(function (p) {
        p.hidden = p.getAttribute("data-panel") !== target;
      });
    });
  });

  /* Donate page: quick amount buttons */
  var amountBtns = document.querySelectorAll(".amount-btn");
  var amountInput = document.getElementById("amount");
  amountBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      amountBtns.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", "true");
      if (amountInput) amountInput.value = btn.getAttribute("data-amount");
    });
  });
  if (amountInput) {
    amountInput.addEventListener("input", function () {
      amountBtns.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    });
  }

  /* Copy-to-clipboard for bank / paybill details */
  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      if (!value) return;
      navigator.clipboard.writeText(value).then(function () {
        var original = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = original; }, 1500);
      });
    });
  });

  /* Donation form submit — placeholder handler.
     Wire this to your backend / payment processor. See donate.html
     comments for exactly where Flutterwave or M-Pesa Daraja hooks in. */
  var donateForm = document.getElementById("donate-form");
  if (donateForm) {
    donateForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = document.getElementById("donate-status");
      var activePanel = document.querySelector("[data-panel]:not([hidden])");
      var method = activePanel ? activePanel.getAttribute("data-panel") : "card";

      if (method === "card") {
        if (typeof FlutterwaveCheckout === "function") {
          launchFlutterwave();
        } else if (status) {
          status.textContent = "Card payment isn't wired up yet — add your Flutterwave public key in js/script.js (see launchFlutterwave).";
        }
      } else if (status) {
        status.textContent = method === "mpesa"
          ? "Enter the paybill and account number above in your M-Pesa app, or connect Daraja STK Push on your backend to push the prompt automatically."
          : "Thank you — please complete the transfer using the account details shown, and email your reference to the address below so we can confirm it.";
      }
    });
  }

  /* Flutterwave inline checkout — safe to keep the public key in
     front-end code (that's what it's for); never put your secret
     key here. Get your public key from the Flutterwave dashboard. */
  function launchFlutterwave() {
    var amount = parseFloat((amountInput && amountInput.value) || "0") || 0;
    var email = (document.getElementById("donor-email") || {}).value || "donor@example.com";
    var name = (document.getElementById("donor-name") || {}).value || "Big Heart Donor";

    FlutterwaveCheckout({
      public_key: "FLWPUBK_TEST-REPLACE_WITH_YOUR_PUBLIC_KEY-X",
      tx_ref: "bigheart-" + Date.now(),
      amount: amount,
      currency: "KES",
      payment_options: "card, mobilemoneykenya, mpesa",
      customer: { email: email, name: name },
      customizations: {
        title: "Big Heart Community",
        description: "Donation to Big Heart Community",
        logo: ""
      },
      callback: function (data) {
        var status = document.getElementById("donate-status");
        if (status) status.textContent = "Jazakumullahu khayran — payment received. May Allah accept it from you.";
      }
    });
  }

  /* Footer year */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
