/* ==========================================================
   Get Construction - crm.js (crm.html)
   The staff CRM. All data is in localStorage (see database.js).

   1. Login check
   2. Small helpers
   3. LEADS section - list, search, filter
   4. LEADS section - one open lead
   5. LEADS section - buttons and dropdowns
   6. PROJECTS section (admin only)
   7. TEAM section (admin only)
   8. Switching sections
   9. Events

   Admins can see and do everything.
   Team members only see leads assigned to them.
   ========================================================== */

const STAFF_KEY = "gc-staff";

let user = null;          // who is logged in: { name, email, role }
let statusFilter = "";    // "" means show every status
let searchText = "";
let openRef = "";         // reference of the lead that is open ("" = none)


/* ---------- 1. Login check ---------- */
// If nobody is logged in (or the account was disbaled) go back to the login page.

function checkLogin() {
  let text = sessionStorage.getItem("gc-user");
  if (text === null) {
    window.location.href = "login.html";
    return null;
  }
  let loggedIn = JSON.parse(text);

  let staff = loadList(STAFF_KEY);
  for (let i = 0; i < staff.length; i++) {
    if (staff[i].email === loggedIn.email && staff[i].active) {
      loggedIn.role = staff[i].role;   // in case an admin changed it
      return loggedIn;
    }
  }
  sessionStorage.removeItem("gc-user");
  window.location.href = "login.html";
  return null;
}


/* ---------- 2. Small helpers ---------- */

function isAdmin() {
  return user.role === "admin";
}

// postion of a lead in the list, or -1 if it isn't there
function findLead(leads, ref) {
  for (let i = 0; i < leads.length; i++) {
    if (leads[i].ref === ref) {
      return i;
    }
  }
  return -1;
}

function staffName(email) {
  let staff = loadList(STAFF_KEY);
  for (let i = 0; i < staff.length; i++) {
    if (staff[i].email === email) {
      return staff[i].name;
    }
  }
  return "";
}

// 1234.5 -> "£1234.50"
function money(amount) {
  if (amount < 0) {
    return "-£" + (-amount).toFixed(2);
  }
  return "£" + amount.toFixed(2);
}

// add up all the income (or all the expenses) of one lead
function total(entries, kind) {
  let sum = 0;
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].kind === kind) {
      sum = sum + entries[i].amount;
    }
  }
  return sum;
}

// the leads this person is allowed to see
function myLeads() {
  let leads = loadList(ENQUIRY_KEY);
  if (isAdmin()) {
    return leads;
  }
  let mine = [];
  for (let i = 0; i < leads.length; i++) {
    if (leads[i].assignedTo === user.email) {
      mine.push(leads[i]);
    }
  }
  return mine;
}


/* ---------- 3. LEADS section - list, search, filter ---------- */

function showLeads() {
  let leads = myLeads();

  // one filter button per status, with how many leads have it
  let tabs = '<button type="button" class="tab' + (statusFilter === "" ? " active" : "") + '" data-status="">All ' + leads.length + '</button>';
  for (let s = 0; s < STATUSES.length; s++) {
    let count = 0;
    for (let i = 0; i < leads.length; i++) {
      if (leads[i].status === STATUSES[s]) {
        count++;
      }
    }
    let active = (statusFilter === STATUSES[s]) ? " active" : "";
    tabs += '<button type="button" class="tab' + active + '" data-status="' + STATUSES[s] + '">' + STATUSES[s] + ' ' + count + '</button>';
  }

  document.getElementById("view").innerHTML = `
    <div class="toolbar">
      <h1>Leads</h1>
      <button type="button" class="btn admin-only" id="reset-db">Reset demo data</button>
    </div>
    <div class="filters">
      ${tabs}
      <label for="search" class="visually-hidden">Search leads</label>
      <input type="search" id="search" placeholder="Search…" value="${escapeHtml(searchText)}">
    </div>
    <div class="list" id="lead-list"></div>`;

  showLeadList();
}

// draws just the list (so the search box keeps its focus while typing)
function showLeadList() {
  let leads = myLeads();
  let search = searchText.toLowerCase();
  let html = "";

  for (let i = 0; i < leads.length; i++) {
    let lead = leads[i];
    let allText = (lead.ref + " " + lead.name + " " + lead.email + " " + lead.phone + " " + lead.postcode + " " +
                   lead.services.join(" ") + " " + lead.details + " " + lead.staffNotes).toLowerCase();

    let statusMatches = (statusFilter === "" || lead.status === statusFilter);
    let searchMatches = (search === "" || allText.indexOf(search) !== -1);
    if (statusMatches && searchMatches) {
      html += leadCard(lead);
    }
  }

  if (html === "") {
    html = '<div class="empty">' + (isAdmin() ? "No leads match." : "No leads assigned to you yet.") + '</div>';
  }
  document.getElementById("lead-list").innerHTML = html;
}

// the closed card: name, services, who it's assigned to, status
function leadCard(lead) {
  let isOpen = (lead.ref === openRef);
  let assigned = lead.assignedTo ? "Assigned: " + escapeHtml(staffName(lead.assignedTo)) : "Unassigned";
  let project = lead.project ? " · Project " + lead.project : "";

  return `
    <details class="lead status-${lead.status.split(" ").join("-")}" data-ref="${lead.ref}" ${isOpen ? "open" : ""}>
      <summary>
        <div>
          <div class="who">${escapeHtml(lead.name)}</div>
          <div class="meta"><span class="pill">${lead.type}</span>${escapeHtml(lead.services.join(", "))} · ${escapeHtml(lead.postcode)}</div>
          <div class="meta">${assigned}${project}</div>
        </div>
        <div class="when">${lead.ref} · ${lead.sentAt}<br><strong class="status-word">${lead.status}</strong></div>
      </summary>
      <div class="body">${isOpen ? leadDetails(lead) : ""}</div>
    </details>`;
}


/* ---------- 4. LEADS section - one open lead ---------- */

function leadDetails(lead) {
  let ref = lead.ref;

  // contact details (only the ones that were filled in)
  let rows = "";
  if (lead.email)    rows += '<dt>Email</dt><dd><a href="mailto:' + escapeHtml(lead.email) + '">' + escapeHtml(lead.email) + '</a></dd>';
  if (lead.phone)    rows += '<dt>Phone</dt><dd><a href="tel:' + escapeHtml(removeSpaces(lead.phone)) + '">' + escapeHtml(lead.phone) + '</a></dd>';
  if (lead.postcode) rows += '<dt>Postcode</dt><dd>' + escapeHtml(lead.postcode) + '</dd>';
  if (lead.address)  rows += '<dt>Address</dt><dd>' + escapeHtml(lead.address) + '</dd>';
  rows += '<dt>Services</dt><dd>' + escapeHtml(lead.services.join(", ")) + '</dd>';
  if (lead.budget)   rows += '<dt>Budget</dt><dd>' + escapeHtml(lead.budget) + '</dd>';
  if (lead.details)  rows += '<dt>Details</dt><dd>' + escapeHtml(lead.details) + '</dd>';

  // status dropdown
  let statusOptions = "";
  for (let i = 0; i < STATUSES.length; i++) {
    let selected = (STATUSES[i] === lead.status) ? " selected" : "";
    statusOptions += "<option" + selected + ">" + STATUSES[i] + "</option>";
  }

  // project dropdown
  let projectOptions =
    '<option value=""' + (lead.project === "" ? " selected" : "") + '>Not a project</option>' +
    '<option value="ongoing"' + (lead.project === "ongoing" ? " selected" : "") + '>Ongoing</option>' +
    '<option value="closed"' + (lead.project === "closed" ? " selected" : "") + '>Closed</option>';

  // "assigned to" dropdown (active staff only)
  let staff = loadList(STAFF_KEY);
  let staffOptions = '<option value="">Unassigned</option>';
  for (let i = 0; i < staff.length; i++) {
    if (staff[i].active) {
      let selected = (lead.assignedTo === staff[i].email) ? " selected" : "";
      staffOptions += '<option value="' + staff[i].email + '"' + selected + '>' + escapeHtml(staff[i].name) + ' (' + staff[i].role + ')</option>';
    }
  }

  // site visits
  let visits = "";
  for (let i = 0; i < lead.visits.length; i++) {
    let v = lead.visits[i];
    visits += '<div class="row"><span>' + v.date + ' · ' + escapeHtml(v.by) + '</span><span class="visit-note">' + escapeHtml(v.note) + '</span></div>';
  }
  if (visits === "") {
    visits = '<div class="meta">No visits logged.</div>';
  }

  // income and expenses
  let income = total(lead.entries, "income");
  let expenses = total(lead.entries, "expense");
  let profit = income - expenses;
  let entries = "";
  for (let i = 0; i < lead.entries.length; i++) {
    let e = lead.entries[i];
    let sign = (e.kind === "income") ? "+" : "-";
    let colour = (e.kind === "income") ? "in" : "out";
    entries += '<div class="row"><span>' + e.date + '</span><span class="' + colour + '">' + sign + money(e.amount) + '</span>' +
               '<span>' + escapeHtml(e.description) + '</span>' +
               '<button type="button" class="btn danger" data-act="remove-entry" data-index="' + i + '">Remove</button></div>';
  }

  return `
    <dl class="fields">${rows}</dl>

    <section>
      <h2>Progress</h2>
      <div class="form">
        <label>Status <select data-act="status">${statusOptions}</select></label>
        <label class="admin-only">Project <select data-act="project">${projectOptions}</select></label>
        <label class="admin-only">Assigned to <select data-act="assign">${staffOptions}</select></label>
      </div>
      <div class="form mt-8">
        <label>Notes <textarea id="notes-${ref}">${escapeHtml(lead.staffNotes)}</textarea></label>
        <button type="button" class="btn" data-act="save-notes">Save notes</button>
        <span class="saved-msg" id="saved-${ref}" aria-live="polite"></span>
      </div>
    </section>

    <section>
      <h2>Site visits</h2>
      ${visits}
      <div class="form mt-8">
        <label>Visit note <textarea id="visit-${ref}" placeholder="Arrived on site, measured patio 6×4m…"></textarea></label>
        <button type="button" class="btn primary" data-act="add-visit">Log visit</button>
      </div>
    </section>

    <section class="admin-only">
      <h2>Income &amp; expenses</h2>
      <div class="row">
        <span>Income <span class="in">${money(income)}</span></span>
        <span>Expenses <span class="out">${money(expenses)}</span></span>
        <strong>${profit >= 0 ? "Profit" : "Loss"} ${money(profit)}</strong>
      </div>
      ${entries}
      <div class="form mt-8">
        <label>Type <select id="kind-${ref}"><option value="expense">Expense</option><option value="income">Income</option></select></label>
        <label>Amount (£) <input id="amount-${ref}" class="amount-input" inputmode="decimal"></label>
        <label>Date <input type="date" id="date-${ref}"></label>
        <label>Description <input id="desc-${ref}" placeholder="Porcelain slabs, deposit…"></label>
        <button type="button" class="btn primary" data-act="add-entry">Add</button>
      </div>
    </section>

    <div class="admin-only">
      <button type="button" class="btn danger" data-act="delete-lead">Delete lead</button>
    </div>`;
}


/* ---------- 5. LEADS section - buttons and dropdowns ---------- */
// Evrey change works the same way: load the list, change the lead, save the list.

// a dropdown (status, project or assigned to) was changed
function changeDropdown(ref, action, value) {
  let leads = loadList(ENQUIRY_KEY);
  let i = findLead(leads, ref);

  if (action === "status")  leads[i].status = value;
  if (action === "project") leads[i].project = value;
  if (action === "assign")  leads[i].assignedTo = value;

  saveList(ENQUIRY_KEY, leads);
  showLeadList();
}

// a button inside an open lead was clicked
function clickButton(ref, action, button) {
  let leads = loadList(ENQUIRY_KEY);
  let i = findLead(leads, ref);

  if (action === "save-notes") {
    leads[i].staffNotes = document.getElementById("notes-" + ref).value;
    saveList(ENQUIRY_KEY, leads);
    document.getElementById("saved-" + ref).innerHTML = "Saved ✓";
    return;
  }

  if (action === "add-visit") {
    let note = document.getElementById("visit-" + ref).value.trim();
    if (note === "") {
      alert("Write a note about the visit first.");
      return;
    }
    leads[i].visits.push({ date: new Date().toLocaleDateString("en-GB"), by: user.name, note: note });
  }

  if (action === "add-entry") {
    let kind = document.getElementById("kind-" + ref).value;
    let amount = Number(document.getElementById("amount-" + ref).value);
    let date = document.getElementById("date-" + ref).value;
    let description = document.getElementById("desc-" + ref).value.trim();
    if (isNaN(amount) || amount <= 0) {
      alert("Enter an amount greater than 0, for example 250 or 99.50.");
      return;
    }
    if (date === "") {
      alert("Choose a date.");
      return;
    }
    leads[i].entries.push({ kind: kind, amount: amount, date: date, description: description });
  }

  if (action === "remove-entry") {
    if (!confirm("Remove this entry?")) {
      return;
    }
    let index = Number(button.getAttribute("data-index"));
    let kept = [];
    for (let e = 0; e < leads[i].entries.length; e++) {
      if (e !== index) {
        kept.push(leads[i].entries[e]);
      }
    }
    leads[i].entries = kept;
  }

  if (action === "delete-lead") {
    if (!confirm("Delete this lead permanently?")) {
      return;
    }
    let kept = [];
    for (let l = 0; l < leads.length; l++) {
      if (leads[l].ref !== ref) {
        kept.push(leads[l]);
      }
    }
    leads = kept;
    openRef = "";
  }

  saveList(ENQUIRY_KEY, leads);
  showLeads();
}


/* ---------- 6. PROJECTS section (admin only) ---------- */
// Leads marked as an ongoing or closed project, with their profit or loss.

function showProjects() {
  let leads = loadList(ENQUIRY_KEY);
  let rows = "";
  let count = 0;
  let allIncome = 0;
  let allExpenses = 0;

  for (let i = 0; i < leads.length; i++) {
    let p = leads[i];
    if (p.project === "") {
      continue;   // not a project
    }
    let income = total(p.entries, "income");
    let expenses = total(p.entries, "expense");
    count++;
    allIncome = allIncome + income;
    allExpenses = allExpenses + expenses;

    rows += `
      <tr>
        <td><strong>${escapeHtml(p.name)}</strong><div class="meta">${escapeHtml(p.services.join(", "))} · ${escapeHtml(p.postcode)}</div></td>
        <td class="status-word">${p.project}</td>
        <td>${escapeHtml(staffName(p.assignedTo)) || "-"}</td>
        <td class="num in">${money(income)}</td>
        <td class="num out">${money(expenses)}</td>
        <td class="num"><strong>${money(income - expenses)}</strong></td>
      </tr>`;
  }

  let table = '<div class="empty">No projects yet. Open a lead and set Project to "Ongoing".</div>';
  if (count > 0) {
    table = `
      <div class="scroll"><table>
        <caption class="visually-hidden">Projects with income, expenses and profit</caption>
        <tr><th scope="col">Project</th><th scope="col">Stage</th><th scope="col">Team</th>
            <th scope="col" class="num">Income</th><th scope="col" class="num">Expenses</th><th scope="col" class="num">Profit / loss</th></tr>
        ${rows}
      </table></div>`;
  }

  let profit = allIncome - allExpenses;
  document.getElementById("view").innerHTML = `
    <div class="toolbar"><h1>Projects</h1></div>
    <div class="totals">
      <div class="card">Projects<b>${count}</b></div>
      <div class="card">Income<b class="in">${money(allIncome)}</b></div>
      <div class="card">Expenses<b class="out">${money(allExpenses)}</b></div>
      <div class="card">${profit >= 0 ? "Profit" : "Loss"}<b class="${profit >= 0 ? "in" : "out"}">${money(profit)}</b></div>
    </div>
    ${table}`;
}


/* ---------- 7. TEAM section (admin only) ---------- */

function showTeam() {
  let staff = loadList(STAFF_KEY);
  let rows = "";

  for (let i = 0; i < staff.length; i++) {
    let s = staff[i];
    let isMe = (s.email === user.email);   // admins can't disable or demote themselves

    let roleBox = '<select data-user-act="role" aria-label="Role for ' + escapeHtml(s.name) + '"' + (isMe ? " disabled" : "") + '>' +
                  '<option' + (s.role === "admin" ? " selected" : "") + '>admin</option>' +
                  '<option' + (s.role === "team" ? " selected" : "") + '>team</option></select>';
    let onOff = "";
    if (!isMe) {
      onOff = '<button type="button" class="btn' + (s.active ? " danger" : "") + '" data-user-act="active">' + (s.active ? "Disable" : "Enable") + '</button>';
    }

    rows += `
      <tr data-index="${i}">
        <td>${escapeHtml(s.name)}${isMe ? " (you)" : ""}</td>
        <td>${escapeHtml(s.email)}</td>
        <td>${roleBox}</td>
        <td>${s.active ? "Active" : "Disabled"}</td>
        <td><button type="button" class="btn" data-user-act="password">Reset password</button> ${onOff}</td>
      </tr>`;
  }

  document.getElementById("view").innerHTML = `
    <div class="toolbar"><h1>Team</h1></div>
    <div class="scroll"><table>
      <caption class="visually-hidden">Staff accounts</caption>
      <tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr>
      ${rows}
    </table></div>

    <h2 class="section-title">Add a user</h2>
    <form class="form card" id="add-user" novalidate>
      <label>Name <input id="new-name" autocomplete="off"></label>
      <label>Email (login) <input type="email" id="new-email" autocomplete="off"></label>
      <label>Password (8+ characters) <input id="new-password" autocomplete="new-password"></label>
      <label>Role <select id="new-role"><option value="team">team</option><option value="admin">admin</option></select></label>
      <button class="btn primary" type="submit">Create user</button>
      <div class="error" id="add-user-error" role="alert"></div>
    </form>`;
}

// the Add a user form: get -> check -> save
function addUser(event) {
  event.preventDefault();
  let name = document.getElementById("new-name").value.trim();
  let email = document.getElementById("new-email").value.trim().toLowerCase();
  let password = document.getElementById("new-password").value;
  let role = document.getElementById("new-role").value;
  let error = document.getElementById("add-user-error");
  let staff = loadList(STAFF_KEY);

  if (!isValidName(name)) {
    error.innerHTML = "Enter a name (at least 2 letters, no numbers).";
    return;
  }
  if (!isValidEmail(email)) {
    error.innerHTML = "Enter a valid email address.";
    return;
  }
  for (let i = 0; i < staff.length; i++) {
    if (staff[i].email === email) {
      error.innerHTML = "There is already an account with that email.";
      return;
    }
  }
  if (password.length < 8) {
    error.innerHTML = "The password needs at least 8 characters.";
    return;
  }

  staff.push({ name: name, email: email, password: password, role: role, active: true });
  saveList(STAFF_KEY, staff);
  showTeam();
}

// Reset password, Disable/Enable, or a role change
function changeUser(index, action, value) {
  let staff = loadList(STAFF_KEY);

  if (action === "password") {
    let newPassword = prompt("New password for " + staff[index].name + " (at least 8 characters):");
    if (newPassword === null) {
      return;   // Cancle was pressed
    }
    if (newPassword.length < 8) {
      alert("The password needs at least 8 characters. It was not changed.");
      return;
    }
    staff[index].password = newPassword;
    alert("Password changed.");
  }
  if (action === "active") {
    staff[index].active = !staff[index].active;
  }
  if (action === "role") {
    staff[index].role = value;
  }

  saveList(STAFF_KEY, staff);
  showTeam();
}


/* ---------- 8. Switching sections ---------- */

function showSection(name) {
  if (!isAdmin()) {
    name = "leads";   // team members only have the Leads section
  }
  $(".nav-btn").removeClass("active");
  $(".nav-btn[data-view='" + name + "']").addClass("active");

  if (name === "leads") showLeads();
  if (name === "projects") showProjects();
  if (name === "team") showTeam();
}


/* ---------- 9. Events ---------- */
// The sections are redrawn often, so the events are attached to #view once
// and jQuery checks which element was clicked ("event delegation").

$(document).ready(function () {
  setUpDatabase();
  user = checkLogin();
  if (user === null) {
    return;
  }

  if (isAdmin()) {
    $("body").addClass("is-admin");   // shows the parts with class "admin-only"
  }
  document.getElementById("who").innerHTML = escapeHtml(user.name) + " · " + user.role;
  showSection("leads");

  // top menu
  $(".nav-btn").on("click", function () {
    showSection($(this).attr("data-view"));
  });
  $("#logout").on("click", function () {
    sessionStorage.removeItem("gc-user");
    window.location.href = "login.html";
  });

  // LEADS: filter buttons and search box
  $("#view").on("click", ".tab", function () {
    statusFilter = $(this).attr("data-status");
    showLeads();
  });
  $("#view").on("input", "#search", function () {
    searchText = this.value;
    showLeadList();
  });

  // LEADS: open or close a lead (only one open at a time)
  $("#view").on("click", ".lead summary", function (event) {
    event.preventDefault();
    let ref = $(this).parent().attr("data-ref");
    if (openRef === ref) {
      openRef = "";
    } else {
      openRef = ref;
    }
    showLeadList();
  });

  // LEADS: dropdowns and buttons inside an open lead
  $("#view").on("change", ".lead select[data-act]", function () {
    let ref = $(this).closest(".lead").attr("data-ref");
    changeDropdown(ref, $(this).attr("data-act"), this.value);
  });
  $("#view").on("click", ".lead button[data-act]", function () {
    let ref = $(this).closest(".lead").attr("data-ref");
    clickButton(ref, $(this).attr("data-act"), this);
  });

  // LEADS: put the database back to its starting data
  $("#view").on("click", "#reset-db", function () {
    if (confirm("Reset the CRM to its starting data? This deletes every lead and staff change.")) {
      resetDatabase();
      openRef = "";
      showLeads();
    }
  });

  // TEAM: add a user, and the buttons/dropdowns in each row
  $("#view").on("submit", "#add-user", addUser);
  $("#view").on("click", "button[data-user-act]", function () {
    changeUser(Number($(this).closest("tr").attr("data-index")), $(this).attr("data-user-act"), "");
  });
  $("#view").on("change", "select[data-user-act]", function () {
    changeUser(Number($(this).closest("tr").attr("data-index")), "role", this.value);
  });
});
