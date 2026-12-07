/* ==========================================================
   Get Construction - login.js (login.html)

   1. Checking the email and password
   2. Events

   Who is logged in is saved in sessionStorage,
   so closing the tab logs you out.
   ========================================================== */


/* ---------- 1. Checking the email and password ---------- */
// get -> check they're filled in -> find a matching account -> open the CRM

function logIn(event) {
  event.preventDefault();   // stop the form relaoding the page

  let email = document.getElementById("login-email").value.trim().toLowerCase();
  let password = document.getElementById("login-password").value;
  let error = document.getElementById("login-error");

  if (email === "" || password === "") {
    error.innerHTML = "Please enter your email and password.";
    return;
  }

  // look through the staff accounts for this email and password
  let staff = loadList("gc-staff");
  let found = null;
  for (let i = 0; i < staff.length; i++) {
    if (staff[i].email === email && staff[i].password === password) {
      found = staff[i];
    }
  }

  if (found === null) {
    error.innerHTML = "Wrong email or password.";
    document.getElementById("login-password").value = "";
    return;
  }
  if (!found.active) {
    error.innerHTML = "This account has been disabled. Ask an admin to enable it.";
    return;
  }

  // remember who logged in (not the password) and go to the CRM
  let loggedIn = { name: found.name, email: found.email, role: found.role };
  sessionStorage.setItem("gc-user", JSON.stringify(loggedIn));
  window.location.href = "crm.html";
}


/* ---------- 2. Events ---------- */

$(document).ready(function () {
  setUpDatabase();   // load the starting data the first time (database.js)

  // already logged in? go straight to the CRM
  if (sessionStorage.getItem("gc-user") !== null) {
    window.location.href = "crm.html";
    return;
  }

  $("#login-form").on("submit", logIn);
});
