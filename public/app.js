/**
 * Progressive enhancement for the contact form: intercepts submit, posts
 * JSON to /api/contact, and reports the result inline. No framework, no
 * build step — plain DOM APIs only.
 */
"use strict";

function getFormValues(form) {
  const data = new FormData(form);
  return {
    name: String(data.get("name") ?? ""),
    email: String(data.get("email") ?? ""),
    phone: String(data.get("phone") ?? ""),
    message: String(data.get("message") ?? ""),
    website: String(data.get("website") ?? ""), // honeypot
  };
}

function setStatus(statusEl, state, message) {
  statusEl.textContent = message;
  statusEl.dataset.state = state;
}

function fieldErrorMessage(fieldErrors) {
  if (!fieldErrors) return "Please check the form and try again.";
  const firstField = Object.keys(fieldErrors)[0];
  const firstMessage = firstField && fieldErrors[firstField]?.[0];
  return firstMessage ?? "Please check the form and try again.";
}

async function submitContactForm(form, statusEl) {
  setStatus(statusEl, "pending", "Sending…");

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(getFormValues(form)),
    });

    if (response.ok) {
      form.reset();
      setStatus(statusEl, "success", "Thanks — we'll be in touch soon.");
      return;
    }

    if (response.status === 429) {
      setStatus(statusEl, "error", "Too many messages sent. Please try again shortly.");
      return;
    }

    const body = await response.json().catch(() => ({}));
    setStatus(statusEl, "error", fieldErrorMessage(body.details));
  } catch {
    setStatus(statusEl, "error", "Network error — please call or email us directly.");
  } finally {
    submitButton.disabled = false;
  }
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const statusEl = form.querySelector(".form-status");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitContactForm(form, statusEl);
  });
}

document.addEventListener("DOMContentLoaded", initContactForm);
