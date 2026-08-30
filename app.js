const initialWatches = [];
const currencySymbols = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  JPY: "¥",
  CAD: "$",
  AUD: "$",
};
const currencyNames = {
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "Pound Sterling",
  INR: "Indian Rupee",
  JPY: "Japanese Yen",
  CAD: "Canadian Dollar",
  AUD: "Australian Dollar",
};

let watches = [...initialWatches];
const $ = (selector) => document.querySelector(selector);

function money(value, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(Number(value));
}
function domainFromUrl(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, "").split(".")[0];
  } catch {
    return "marketplace";
  }
}
function renderWatches() {
  const list = $("#watchList");
  if (!watches.length) {
    list.innerHTML = `<div class="empty-state"><span class="empty-icon"><i data-lucide="radar"></i></span><div><strong>Your radar is clear.</strong><p>Add a product URL above to start your first watch.</p></div></div>`;
    $("#activeCount").textContent = "00";
    $("#savingsValue").textContent = money(0);
    lucide.createIcons();
    return;
  }
  list.innerHTML = watches
    .map((watch, index) => {
      const progress = Math.min(
        99,
        Math.round((watch.target / watch.current) * 100),
      );
      const close = progress >= 88;
      const currency = watch.currency || "USD";
      return `<article class="watch-item">
      <div class="store-icon ${watch.store}">${watch.short}</div>
      <div class="product-copy"><div class="product-name" title="${watch.name}">${watch.name}</div><div class="product-url">${domainFromUrl(watch.url)} <span>·</span> Checked ${watch.checked}</div></div>
      <div class="watch-meta"><span class="price-label">Current price</span><strong class="price-value">${money(watch.current, currency)}</strong></div>
      <div class="watch-progress"><div class="progress-wrap"><span>Target ${money(watch.target, currency)}</span><div class="progress-bar"><div class="progress-fill ${close ? "close" : ""}" style="width:${progress}%"></div></div><span class="progress-percent">${progress}% there</span></div></div>
      <div class="watch-actions"><button class="refresh-button" type="button" data-refresh="${index}" aria-label="Update price for ${watch.name}"><i data-lucide="refresh-cw"></i><span>Update</span></button><a class="visit-button" href="${watch.url}" target="_blank" rel="noopener noreferrer">Visit <i data-lucide="external-link"></i></a><button class="remove-button" type="button" data-remove="${index}" aria-label="Remove ${watch.name}"><i data-lucide="trash-2"></i><span>Remove</span></button><button class="more-button" type="button" data-options="${index}" aria-label="More options for ${watch.name}"><i data-lucide="more-vertical"></i></button></div>
    </article>`;
    })
    .join("");
  $("#activeCount").textContent = String(watches.length).padStart(2, "0");
  $("#savingsValue").textContent = money(
    watches.reduce(
      (total, item) => total + Math.max(0, item.current - item.target),
      0,
    ),
  );
  lucide.createIcons();
}

function showToast(message) {
  $("#toastMessage").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(
    () => $("#toast").classList.remove("show"),
    3200,
  );
}

function refreshPrice(index, announce = true) {
  const watch = watches[index];
  if (!watch) return;
  const change = 1 + (Math.random() * 0.08 - 0.04);
  watch.current = Math.max(0.01, Number((watch.current * change).toFixed(2)));
  watch.checked = "just now";
  renderWatches();
  if (watch.current <= watch.target) {
    showToast(
      "Price alert: " +
        money(watch.current, watch.currency) +
        " reached your target.",
    );
  } else if (announce) {
    showToast("Price updated for " + watch.name + ".");
  }
}

function setAuthMode(mode) {
  const signup = mode === "signup";
  document
    .querySelectorAll(".auth-tab")
    .forEach((tab) =>
      tab.classList.toggle("active", tab.dataset.mode === mode),
    );
  $("#authTitle").textContent = signup
    ? "Create your radar"
    : "Sign in to Vigilo";
  $("#authSubtitle").textContent = signup
    ? "Start watching the prices that matter."
    : "Your watchlist is waiting.";
  $("#authButtonText").textContent = signup
    ? "Create my radar"
    : "Enter my radar";
}

document
  .querySelectorAll(".auth-tab")
  .forEach((tab) =>
    tab.addEventListener("click", () => setAuthMode(tab.dataset.mode)),
  );
$("#authForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("#username").value.trim() || $("#email").value.split("@")[0];
  $("#profileName").textContent = name;
  $("#profileEmail").textContent = $("#email").value;
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  $("#avatarInitial").textContent = initials;
  $("#topAvatar").textContent = initials;
  $("#authOverlay").classList.add("hidden");
  showToast("Welcome to your radar, " + name + ".");
});

$("#trackForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const url = $("#productUrl").value.trim();
  const price = Number($("#targetPrice").value);
  const currency = $("#currencySelect").value;
  const domain = domainFromUrl(url);
  const knownStore = domain.includes("etsy")
    ? "etsy"
    : domain.includes("ebay")
      ? "ebay"
      : "amazon";
  const short =
    knownStore === "amazon" ? "a" : knownStore === "etsy" ? "e" : "eB";
  watches.unshift({
    store: knownStore,
    short,
    name: "New product from " + domain,
    url,
    current: price * 1.18,
    target: price,
    currency,
    checked: "just now",
  });
  renderWatches();
  event.target.reset();
  $("#urlHint").textContent = "Watching " + domain + " for price changes";
  showToast("Watch added to your radar.");
});

$("#currencySelect").addEventListener("change", (event) => {
  const currency = event.target.value;
  $("#currencySymbol").textContent = currencySymbols[currency];
  $("#currencyHint").textContent = `Target price in ${currencyNames[currency]}`;
});

$("#watchList").addEventListener("click", (event) => {
  const refreshButton = event.target.closest("[data-refresh]");
  if (refreshButton) {
    refreshPrice(Number(refreshButton.dataset.refresh));
    return;
  }
  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) {
    const removed = watches.splice(Number(removeButton.dataset.remove), 1)[0];
    renderWatches();
    showToast("Removed " + removed.name + " from your radar.");
    return;
  }
  const optionsButton = event.target.closest("[data-options]");
  if (!optionsButton) return;
  showToast("Watch options will be available here soon.");
});

$(".password-toggle").addEventListener("click", () => {
  const input = $("#password");
  input.type = input.type === "password" ? "text" : "password";
});
$("#notificationsButton").addEventListener("click", () =>
  showToast("No new price alerts. You are all caught up."),
);
$("#profileButton").addEventListener("click", () => {
  const menu = $("#profileMenu");
  const isOpen = menu.classList.toggle("open");
  $("#profileButton").setAttribute("aria-expanded", String(isOpen));
});
$("#logoutButton").addEventListener("click", () => {
  $("#profileMenu").classList.remove("open");
  $("#profileButton").setAttribute("aria-expanded", "false");
  $("#authOverlay").classList.remove("hidden");
  $("#authForm").reset();
  setAuthMode("login");
  showToast("You have been logged out.");
});
$("#topAvatar").addEventListener("click", () => $("#profileButton").click());
$("#sortButton").addEventListener("click", () => {
  watches.reverse();
  renderWatches();
  showToast("Watchlist order updated.");
});

renderWatches();
lucide.createIcons();
setInterval(
  () => watches.forEach((_, index) => refreshPrice(index, false)),
  30000,
);
