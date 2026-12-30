"use strict";

// Product categories match the existing Products page.
const products = [
  { id: "bread", name: "Breads" },
  { id: "pastries", name: "Pastries and cookies" },
  { id: "cakes", name: "Cakes" }
];

const storageKeys = {
  favorites: "northStarBakery.favorites",
  request: "northStarBakery.request"
};

const requestTypes = ["preorder", "question"];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function loadFavorites() {
  const saved = readStorage(storageKeys.favorites, []);
  return Array.isArray(saved)
    ? products.filter(product => saved.includes(product.id)).map(product => product.id)
    : [];
}

function setupFavorites() {
  const panel = document.querySelector("#favorites-panel");
  if (!panel) return;

  let favorites = loadFavorites();
  const options = document.querySelector("#favorite-options");
  const list = document.querySelector("#favorite-list");
  const note = document.querySelector("#storage-note");
  const buttons = new Map();

  function renderFavorites() {
    products.forEach(product => {
      const selected = favorites.includes(product.id);
      const button = buttons.get(product.id);
      button.setAttribute("aria-pressed", String(selected));
      button.textContent = (selected ? "Remove: " : "Save: ") + product.name;
    });

    list.replaceChildren();
    products.filter(product => favorites.includes(product.id)).forEach(product => {
      const item = document.createElement("li");
      item.textContent = product.name;
      list.append(item);
    });

    document.querySelector("#favorite-count").textContent =
      "Your favorites (" + favorites.length + ")";

    document.querySelector("#favorite-empty").hidden = favorites.length > 0;
    document.querySelector("#favorite-preorder").hidden = favorites.length === 0;
  }

  function toggleFavorite(id) {
    favorites = favorites.includes(id)
      ? favorites.filter(savedId => savedId !== id)
      : [...favorites, id];

    const saved = writeStorage(storageKeys.favorites, favorites);

    note.textContent = saved
      ? "Favorites saved on this device."
      : "Favorites could not be saved in this browser.";

    renderFavorites();
  }

  products.forEach(product => {
    const button = document.createElement("button");
    button.type = "button";
    button.addEventListener("click", () => toggleFavorite(product.id));
    buttons.set(product.id, button);
    options.append(button);
  });

  renderFavorites();

  if (favorites.length) {
    note.textContent = "Your saved favorites have been restored.";
  }

  panel.hidden = false;
}

// Form validation rules.
const validationRules = {
  name: field => !field.value.trim() ? "Enter your full name." : "",

  email: field => {
    if (!field.value.trim()) return "Enter your email address.";
    return field.validity.typeMismatch
      ? "Enter a valid email address (name@example.com)."
      : "";
  },

  request: field => !requestTypes.includes(field.value)
    ? "Choose a request type."
    : "",

  details: field => field.value.trim().length < 5
    ? "Enter at least 5 characters describing your items or question."
    : ""
};

function validateField(field) {
  const message = validationRules[field.name](field);
  const feedback = document.getElementById(field.name + "-error");

  feedback.textContent = message;

  if (message) {
    field.setAttribute("aria-invalid", "true");
  } else {
    field.removeAttribute("aria-invalid");
  }

  return message === "";
}

function setupInquiryForm() {
  const form = document.querySelector("#inquiry-form");
  if (!form) return;

  form.noValidate = true;

  const request = form.elements.request;
  const status = document.querySelector("#form-status");
  const note = document.querySelector("#saved-request-note");
  const savedRequest = readStorage(storageKeys.request, "");

  if (requestTypes.includes(savedRequest)) {
    request.value = savedRequest;
    note.textContent = "Your last request type has been restored.";
    note.hidden = false;
  }

  // Fill request details from saved favorites.
  if (new URLSearchParams(location.search).get("favorites") === "1") {
    const favorites = loadFavorites();
    const names = products
      .filter(product => favorites.includes(product.id))
      .map(product => product.name);

    if (names.length) {
      request.value = "preorder";
      form.elements.details.value =
        "I would like to ask about: " + names.join(", ") + ".";

      note.textContent =
        "Your saved favorites have been added to this pre-order.";

      note.hidden = false;
      writeStorage(storageKeys.request, request.value);
    }
  }

  request.addEventListener("change", () => {
    note.hidden = false;

    note.textContent = writeStorage(storageKeys.request, request.value)
      ? "Your request type is remembered for your next visit."
      : "Your request type could not be saved in this browser.";
  });

  const fields = Object.keys(validationRules)
    .map(name => form.elements[name]);

  let attempted = false;

  fields.forEach(field => {
    const eventName = field.tagName === "SELECT" ? "change" : "input";

    field.addEventListener(eventName, () => {
      if (attempted) validateField(field);
      status.hidden = true;
    });
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    attempted = true;

    const invalid = fields.filter(field => !validateField(field));
    status.hidden = false;

    if (invalid.length) {
      status.textContent =
        "Please correct the highlighted fields before continuing.";

      invalid[0].focus();
      return;
    }

    status.textContent =
      "Your request passed validation. This demo does not send requests.";
  });
}

setupFavorites();
setupInquiryForm();
