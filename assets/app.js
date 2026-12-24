/* Arche — Interactive Controls (Zero Dependencies) */
(function () {
  "use strict";

  // First-party same-origin inquiry intake endpoint (Cloudflare Worker + D1 + Email Service)
  var INQUIRY_ENDPOINT = "/api/inquiry";
  var INQUIRY_TIMEOUT_MS = 10000;
  var MAX_SCOPE_LENGTH = 8000;

  // 1. Mobile Navigation Drawer
  var navToggle = document.querySelector("[data-nav-toggle]");
  var siteNav = document.querySelector("[data-site-nav]");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var open = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    siteNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        siteNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 2. Interactive Series I Tabs
  document.querySelectorAll("[data-pillar-card]").forEach(function (card) {
    var tabs = card.querySelectorAll("[data-tab-target]");
    var panels = card.querySelectorAll("[data-tab-panel]");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.getAttribute("data-tab-target");
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        panels.forEach(function (p) {
          var active = p.getAttribute("data-tab-panel") === target;
          p.classList.toggle("is-active", active);
        });
      });
    });
  });

  // 2B. Frontier Observatory Interactive Tabs (+ Keyboard Arrow Support)
  document.querySelectorAll("[data-observatory]").forEach(function (shell) {
    var tabs = Array.prototype.slice.call(shell.querySelectorAll("[data-obs-target]"));
    var panels = Array.prototype.slice.call(shell.querySelectorAll("[data-obs-panel]"));

    function activateTab(tab) {
      var target = tab.getAttribute("data-obs-target");
      tabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      panels.forEach(function (p) {
        var active = p.getAttribute("data-obs-panel") === target;
        p.classList.toggle("is-active", active);
      });
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        activateTab(tab);
      });
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          var nextIdx = e.key === "ArrowRight" ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
          activateTab(tabs[nextIdx]);
          tabs[nextIdx].focus();
        }
      });
    });
  });

  // 2C. Active Navigation Scroll-Spy
  if (typeof IntersectionObserver !== "undefined" && siteNav) {
    var navLinks = Array.prototype.slice.call(siteNav.querySelectorAll('a[href^="#"]'));
    var sectionMap = [];
    navLinks.forEach(function (link) {
      var id = (link.getAttribute("href") || "").slice(1);
      var sec = id ? document.getElementById(id) : null;
      if (sec) sectionMap.push({ link: link, sec: sec });
    });

    if (sectionMap.length > 0) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            sectionMap.forEach(function (item) {
              item.link.classList.toggle("is-active", item.sec === entry.target);
            });
          });
        },
        { rootMargin: "-22% 0px -62% 0px", threshold: 0.01 }
      );
      sectionMap.forEach(function (item) {
        observer.observe(item.sec);
      });
    }
  }

  // 3. Engineering & Standardization Roadmap Filters (Artifact + License/Track)
  var filterButtons = document.querySelectorAll("[data-milestone-filter]");
  var milestoneRows = document.querySelectorAll("[data-milestone-row]");
  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var filter = btn.getAttribute("data-milestone-filter");
      filterButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      milestoneRows.forEach(function (row) {
        var artifact = row.getAttribute("data-milestone-row");
        var track = row.getAttribute("data-milestone-track");
        var show = false;
        if (filter === "all") {
          show = true;
        } else if (filter && filter.indexOf("track:") === 0) {
          show = track === filter.slice(6);
        } else {
          show = artifact === filter;
        }
        row.classList.toggle("is-hidden", !show);
      });
    });
  });

  // 4. Inquiry Intake Routing & Safe Track Pre-Selection
  var trackSelect = document.getElementById("inquiry-track");
  var ndaCheckbox = document.getElementById("inquiry-nda");
  var routingDisplay = document.getElementById("routing-target");
  var inquiryForm = document.getElementById("inquiry-form");
  var submitBtn = document.getElementById("submit-inquiry-btn");
  var copyBriefBtn = document.getElementById("copy-brief-btn");
  var formStatus = document.getElementById("form-status");

  function getTargetEmail(trackValue) {
    if (trackValue === "Public-Goods Grants & Academic Research") {
      return "grants@arche-research.org";
    }
    if (trackValue === "Security Disclosure & Standards (NIST / EF)") {
      return "security@arche-research.org";
    }
    return "enterprise@arche-research.org";
  }

  function updateRoutingTarget() {
    if (!trackSelect || !routingDisplay) return;
    routingDisplay.textContent = getTargetEmail(trackSelect.value);
  }

  if (trackSelect) {
    trackSelect.addEventListener("change", updateRoutingTarget);
    updateRoutingTarget();
  }

  document.querySelectorAll("[data-select-track]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (!trackSelect) return;
      var val = link.getAttribute("data-select-track");
      var exists =
        val &&
        Array.prototype.some.call(trackSelect.options, function (opt) {
          return opt.value === val;
        });
      if (exists) {
        trackSelect.value = val;
        updateRoutingTarget();
        trackSelect.classList.remove("is-highlighted");
        void trackSelect.offsetWidth;
        trackSelect.classList.add("is-highlighted");
        setTimeout(function () {
          trackSelect.classList.remove("is-highlighted");
        }, 1400);
      }
    });
  });

  function fieldVal(id) {
    var el = document.getElementById(id);
    return el ? (el.value || "").trim() : "";
  }

  function collectInquiry() {
    var nameOrg = fieldVal("inquiry-name");
    var email = fieldVal("inquiry-email");
    var track = fieldVal("inquiry-track");
    var timeline = fieldVal("inquiry-timeline");
    var rawScope = fieldVal("inquiry-scope");
    var ndaRequired = !!(ndaCheckbox && ndaCheckbox.checked);
    var scope = rawScope ? (ndaRequired ? "[Mutual NDA Required]\n" + rawScope : rawScope) : "";
    var hpToken = fieldVal("inquiry-hp-token");
    var recipient = getTargetEmail(track);
    return {
      nameOrg: nameOrg,
      email: email,
      track: track,
      timeline: timeline,
      ndaRequired: ndaRequired,
      scope: scope,
      rawScope: rawScope,
      recipient: recipient,
      source: window.location.href || "https://arche-research.org/#contact",
      hpToken: hpToken
    };
  }

  function formatInquiryText(data) {
    var lines = [
      "Arche Inquiry Brief",
      "==========================================",
      "To:                 " + data.recipient,
      "Name / Org:         " + (data.nameOrg || "(not provided)"),
      "Work Email:         " + (data.email || "(not provided)"),
      "Engagement Track:   " + data.track,
      "Target Timeline:    " + data.timeline,
      "Mutual NDA:         " + (data.ndaRequired ? "Required" : "Not requested"),
      "",
      "Technical Scope:",
      data.rawScope || "(not provided)",
      "",
      "-- Submitted via https://arche-research.org/#contact"
    ];
    return lines.join("\n");
  }

  function setStatus(message, isError) {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.classList.toggle("is-error", !!isError);
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "0";
        ta.style.left = "0";
        ta.style.width = "1px";
        ta.style.height = "1px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("Clipboard copy unavailable"));
      } catch (err) {
        reject(err);
      }
    });
  }

  if (inquiryForm) {
    inquiryForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = collectInquiry();
      if (!data.nameOrg || !data.email || !data.rawScope) {
        setStatus("Please fill in Name & Organization, Work Email, and Brief Technical Scope.", true);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        setStatus("Please enter a valid work email address.", true);
        return;
      }
      if (data.rawScope.length > MAX_SCOPE_LENGTH) {
        setStatus(
          "Please keep the technical brief under " +
            MAX_SCOPE_LENGTH +
            " characters (for longer specifications, use PGP-encrypted email).",
          true
        );
        return;
      }

      if (INQUIRY_ENDPOINT) {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Submitting...";
        }
        setStatus("Submitting inquiry securely...", false);

        var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timeoutId = controller
          ? setTimeout(function () {
              controller.abort();
            }, INQUIRY_TIMEOUT_MS)
          : null;

        fetch(INQUIRY_ENDPOINT, {
          method: "POST",
          mode: "same-origin",
          credentials: "omit",
          redirect: "follow",
          signal: controller ? controller.signal : undefined,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify(data)
        })
          .then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.json();
          })
          .then(function (result) {
            if (!result || result.ok !== true) {
              throw new Error((result && result.error) || "Submission rejected");
            }
            var refNote = result.id ? " (Ref: " + result.id + ")" : "";
            setStatus(
              "Inquiry received" +
                refNote +
                " — routed for " +
                data.recipient +
                ". Thank you; we will respond directly.",
              false
            );
            inquiryForm.reset();
            updateRoutingTarget();
          })
          .catch(function () {
            setStatus(
              "Direct submission could not complete (network/firewall policy). Click 'Copy Structured Brief' or email " +
                data.recipient +
                " directly.",
              true
            );
          })
          .finally(function () {
            if (timeoutId) clearTimeout(timeoutId);
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = "Submit Inquiry";
            }
          });
        return;
      }

      var subject = "[Arche] " + data.track + " — " + data.nameOrg;
      var body = formatInquiryText(data);
      window.location.href =
        "mailto:" +
        encodeURIComponent(data.recipient) +
        "?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(body);
    });
  }

  if (copyBriefBtn) {
    copyBriefBtn.addEventListener("click", function () {
      var data = collectInquiry();
      var body = formatInquiryText(data);
      copyToClipboard(body)
        .then(function () {
          setStatus(
            "Structured brief copied to clipboard — paste into an email to " + data.recipient + ".",
            false
          );
        })
        .catch(function () {
          setStatus("Unable to access clipboard. Please email " + data.recipient + " directly.", true);
        });
    });
  }

  // 5. Generic Copy Buttons (Verification CLI, Emails, Fingerprint, BibTeX)
  document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy-text") || "";
      var original = btn.textContent;
      copyToClipboard(text)
        .then(function () {
          btn.textContent = "Copied";
          setTimeout(function () {
            btn.textContent = original;
          }, 1800);
        })
        .catch(function () {
          btn.textContent = "Copy failed";
          setTimeout(function () {
            btn.textContent = original;
          }, 1800);
        });
    });
  });

  document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetId = btn.getAttribute("data-copy-target");
      var el = targetId ? document.getElementById(targetId) : null;
      if (!el) return;
      var original = btn.textContent;
      copyToClipboard(el.textContent.trim())
        .then(function () {
          btn.textContent = "Copied";
          setTimeout(function () {
            btn.textContent = original;
          }, 1800);
        })
        .catch(function () {
          btn.textContent = "Copy failed";
          setTimeout(function () {
            btn.textContent = original;
          }, 1800);
        });
    });
  });

  // 6. BibTeX Drawers
  document.querySelectorAll("[data-bibtex-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-bibtex-toggle");
      var drawer = id ? document.getElementById(id) : null;
      if (!drawer) return;
      var open = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Hide BibTeX" : "Cite (BibTeX)";
    });
  });
})();
