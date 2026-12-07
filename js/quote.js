/* ==========================================================
   Get Construction - quote.js (every website page)
   The 3-step "Request a quote" form.

   1. Opening and closing the form
   2. Moving between steps
   3. Reading the form
   4. The summary sentence at the top
   5. Checking each step
   6. Sending (saving to the database)
   7. Events
   ========================================================== */

let currentStep = 1;
let lastLink = null;   // the link that opened the form, so we can go back to it


/* ---------- 1. Opening and closing the form ---------- */

function openQuote(service) {
  // if a service was choosen on the page (e.g. "Paving"), tick it
  if (service) {
    let boxes = document.getElementsByName("q-service");
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].value === service) {
        boxes[i].checked = true;
      }
    }
  }
  updateTiles();
  updateBrief();
  showStep(1, "");

  document.getElementById("quote-form").hidden = false;
  document.getElementById("q-done").hidden = true;
  $("#quote-dialog").addClass("open");
  $("body").addClass("no-scroll");
  document.getElementById("quote-dialog").focus();
}

function closeQuote() {
  $("#quote-dialog").removeClass("open");
  $("body").removeClass("no-scroll");
  if (lastLink) {
    lastLink.focus();
  }
}


/* ---------- 2. Moving between steps ---------- */

// direction is "right" (Continue), "left" (Back) or "" (no slide)
function showStep(number, direction) {
  currentStep = number;

  for (let i = 1; i <= 3; i++) {
    let step = document.getElementById("q-step-" + i);
    step.hidden = (i !== number);
    step.className = "q-body";
    if (i === number && direction !== "") {
      step.className = "q-body from-" + direction;
    }
    // fill in the progres bars up to this step
    let bar = document.getElementById("q-bar-" + i);
    if (i <= number) {
      bar.className = "step-mark-bar filled";
    } else {
      bar.className = "step-mark-bar";
    }
  }

  document.getElementById("q-step-label").innerHTML = "Step 0" + number + " / 03";
  document.getElementById("q-hint").hidden = (number > 1);
  document.getElementById("q-back").hidden = (number === 1);
  document.getElementById("q-next").innerHTML = (number === 3) ? "Send request →" : "Continue →";
  showError("", "");
}


/* ---------- 3. Reading the form ---------- */

function getValue(id) {
  return document.getElementById(id).value.trim();
}

// the ticked services, as an array
function getServices() {
  let boxes = document.getElementsByName("q-service");
  let chosen = [];
  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].checked) {
      if (boxes[i].value === "Other") {
        chosen.push(getValue("q-other") || "Something else");
      } else {
        chosen.push(boxes[i].value);
      }
    }
  }
  return chosen;
}

// the chosen budget, or "" if none
function getBudget() {
  let options = document.getElementsByName("q-budget");
  for (let i = 0; i < options.length; i++) {
    if (options[i].checked) {
      return options[i].value;
    }
  }
  return "";
}

// show a tick on chosen tiles and a red border on the chosen budget
function updateTiles() {
  let boxes = document.getElementsByName("q-service");
  for (let i = 0; i < boxes.length; i++) {
    $(boxes[i]).parent().toggleClass("on", boxes[i].checked);
  }
  let options = document.getElementsByName("q-budget");
  for (let i = 0; i < options.length; i++) {
    $(options[i]).parent().toggleClass("active", options[i].checked);
  }
  // "Something else" shows an extra text box
  document.getElementById("q-other-field").hidden = !document.getElementById("q-other-box").checked;
}


/* ---------- 4. The summary sentence at the top ---------- */

function updateBrief() {
  let services = getServices().join(" + ");
  let postcode = getValue("q-postcode").toUpperCase();
  let budget = getBudget();

  let what = services ? "<b>" + escapeHtml(services) + "</b>" : "<i>my project</i>";
  let where = postcode ? "<b>" + escapeHtml(postcode) + "</b>" : "<i>my area</i>";
  let money = budget ? "<b>" + budget + "</b>" : "<i>to be decided</i>";

  document.getElementById("q-brief").innerHTML = "“I need help with " + what + " in " + where + ", budget " + money + ".”";
}


/* ---------- 5. Checking each step ---------- */

// show an error message, and mark the box that caused it
function showError(message, boxId) {
  document.getElementById("q-error").innerHTML = message;
  $("#quote-form input").removeAttr("aria-invalid");
  if (boxId !== "") {
    let box = document.getElementById(boxId);
    box.setAttribute("aria-invalid", "true");
    box.focus();
  }
}

// returns true if the current step is filled in corectly
function checkStep() {
  if (currentStep === 1) {
    if (getServices().length === 0) {
      showError("Pick at least one thing we can help with.", "");
      return false;
    }
    if (document.getElementById("q-other-box").checked && getValue("q-other").length < 3) {
      showError("Tell us what the job is.", "q-other");
      return false;
    }
  }

  if (currentStep === 2) {
    if (getValue("q-flat") === "") {
      showError("Please add your house number or name.", "q-flat");
      return false;
    }
    if (getValue("q-postcode") === "") {
      showError("Please add your postcode.", "q-postcode");
      return false;
    }
    if (!isValidPostcode(getValue("q-postcode"))) {
      showError("That doesn’t look like a UK postcode — try something like BR1 2AB.", "q-postcode");
      return false;
    }
  }

  if (currentStep === 3) {
    let name = getValue("q-name");
    let phone = getValue("q-phone");
    let email = getValue("q-email");

    if (name === "") {
      showError("Please add your name.", "q-name");
      return false;
    }
    if (!isValidName(name)) {
      showError("Your name should be at least 2 letters and have no numbers.", "q-name");
      return false;
    }
    if (phone === "" && email === "") {
      showError("Add a phone number or an email so we can reply.", "q-phone");
      return false;
    }
    if (phone !== "" && !isValidPhone(phone)) {
      showError("Enter a UK phone number, like 07700 900123.", "q-phone");
      return false;
    }
    if (email !== "" && !isValidEmail(email)) {
      showError("That email address doesn’t look right.", "q-email");
      return false;
    }
  }

  showError("", "");
  return true;
}


/* ---------- 6. Sending (saving to the database) ---------- */

function sendQuote() {
  let saved = addEnquiry({
    type: "Quote",
    services: getServices(),
    budget: getBudget() || "Not given",
    address: (getValue("q-flat") + " " + getValue("q-street")).trim(),
    postcode: formatPostcode(getValue("q-postcode")),
    name: getValue("q-name"),
    phone: getValue("q-phone"),
    email: getValue("q-email"),
    details: getValue("q-notes")
  });

  // show the "Request received" screen
  let firstName = saved.name.split(" ")[0];
  document.getElementById("q-done-title").innerHTML = "Request received, " + escapeHtml(firstName) + ".";
  document.getElementById("q-done-brief").innerHTML = document.getElementById("q-brief").innerHTML;
  document.getElementById("q-ref").innerHTML = saved.ref;
  document.getElementById("quote-form").hidden = true;
  document.getElementById("q-done").hidden = false;
  document.getElementById("q-done-title").focus();

  // emtpy the form for next time
  document.getElementById("quote-form").reset();
  updateTiles();
  updateBrief();
}


/* ---------- 7. Events ---------- */

$(document).ready(function () {
  updateBrief();

  // any link with href="#quote" opens the form
  $(document).on("click", 'a[href="#quote"]', function (event) {
    event.preventDefault();
    lastLink = this;
    openQuote($(this).attr("data-quote"));
  });

  // Continue / Send (also runs when Enter is pressed in a box)
  $("#quote-form").on("submit", function (event) {
    event.preventDefault();
    if (!checkStep()) {
      return;
    }
    if (currentStep < 3) {
      showStep(currentStep + 1, "right");
    } else {
      sendQuote();
    }
  });

  $("#q-back").on("click", function () {
    showStep(currentStep - 1, "left");
  });

  // ticking a service or choosing a budget
  $("#quote-form").on("change", "input[type=checkbox], input[type=radio]", function () {
    updateTiles();
    updateBrief();
    showError("", "");
  });

  // typing: update the summary and clear the error
  $("#quote-form").on("input", "input, textarea", function () {
    updateBrief();
    if (this.getAttribute("aria-invalid") === "true") {
      showError("", "");
    }
  });

  // closing: ✕ button, Done button, Escape key, or clicking the dark background
  $("#q-close, #q-done-close").on("click", closeQuote);
  $(document).on("keydown", function (event) {
    if (event.key === "Escape" && $("#quote-dialog").hasClass("open")) {
      closeQuote();
    }
  });
  $("#quote-dialog").on("click", function (event) {
    if (event.target === this || event.target.id === "quote-panel") {
      closeQuote();
    }
  });
});
