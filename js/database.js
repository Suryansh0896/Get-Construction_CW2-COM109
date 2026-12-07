/* ==========================================================
   Get Construction - database.js  (THE DATABASE FILE)

   1. Staff accounts
   2. Lead statuses
   3. Sample leads
   4. Loading the data into localStorage
   5. Resetting the data

   The first time the CRM opens, this data is copied into localStorage.
   After that, localStorage is the live database:
     gc-staff      - staff accounts (used by the login page)
     gc-enquiries  - leads (quote requests from the website)
     gc-db-ready   - "yes" once the data has been loaded

   NOTE: this is a coursework demo that runs in the browser only.
   The passwords below can be read by anyone. A real system would
   check logins on a server and store passwords hashed.
   ========================================================== */


/* ---------- 1. Staff accounts ---------- */
// role "admin" can do everything, "team" only sees leads assigned to them
const STAFF = [
  { name: "Site Admin", email: "admin@getconstruction.example", password: "admin123", role: "admin", active: true },
  { name: "Sam Patel",  email: "sam@getconstruction.example",   password: "team1234", role: "team",  active: true },
  { name: "Jo Morgan",  email: "jo@getconstruction.example",    password: "team5678", role: "team",  active: true }
];


/* ---------- 2. Lead statuses ---------- */
const STATUSES = ["new", "contacted", "site visit", "quoted", "won", "lost", "spam"];


/* ---------- 3. Sample leads ---------- */
// so the CRM has somethng in it the first time it opens
const SAMPLE_LEADS = [
  {
    ref: "GC-1001", type: "Quote", sentAt: "24/11/2026, 09:12:00",
    name: "Priya Shah", email: "priya.shah@example.com", phone: "07700 900111",
    postcode: "BR1 2AB", address: "14 Elm Road", services: ["Patios", "Garden Lighting"],
    budget: "£15k – £30k", details: "Sandstone patio off the kitchen with lighting along the path.",
    status: "quoted", assignedTo: "sam@getconstruction.example", project: "",
    staffNotes: "Quote sent 26/11. Follow up next week.",
    visits: [{ date: "25/11/2026", by: "Sam Patel", note: "Measured 6m x 4m. Level change of 30cm by the back door." }],
    entries: []
  },
  {
    ref: "GC-1002", type: "Quote", sentAt: "20/11/2026, 16:40:00",
    name: "Tom Hughes", email: "", phone: "020 7946 0456",
    postcode: "SE10 9LS", address: "8 Park Row", services: ["Driveways"],
    budget: "£5k – £15k", details: "Old block paving is sinking. Interested in resin-bound.",
    status: "won", assignedTo: "jo@getconstruction.example", project: "ongoing",
    staffNotes: "Start date 8 December.",
    visits: [{ date: "21/11/2026", by: "Jo Morgan", note: "Sub-base failed near the gate. Full dig-out needed." }],
    entries: [
      { kind: "income",  amount: 4500, date: "2026-11-28", description: "Deposit" },
      { kind: "expense", amount: 1850, date: "2026-11-29", description: "Resin and aggregate" }
    ]
  },
  {
    ref: "GC-1003", type: "Quote", sentAt: "29/11/2026, 11:05:00",
    name: "Aisha Khan", email: "aisha.k@example.com", phone: "",
    postcode: "DA5 1AA", address: "3 Oak Close", services: ["Decking", "Planting"],
    budget: "£5k – £15k", details: "Raised composite deck and new borders.",
    status: "new", assignedTo: "", project: "", staffNotes: "",
    visits: [], entries: []
  }
];


/* ---------- 4. Loading the data into localStorage ---------- */

function setUpDatabase() {
  // staff accounts - only the first time
  if (localStorage.getItem("gc-staff") === null) {
    localStorage.setItem("gc-staff", JSON.stringify(STAFF));
  }

  let leads = loadList(ENQUIRY_KEY);

  // sample leads - only the first time (keeps any requests already sent from the website)
  if (localStorage.getItem("gc-db-ready") === null) {
    for (let i = 0; i < SAMPLE_LEADS.length; i++) {
      leads.push(SAMPLE_LEADS[i]);
    }
    localStorage.setItem("gc-db-ready", "yes");
  }

  // make sure every lead has every field (leads saved by older versions may not)
  for (let i = 0; i < leads.length; i++) {
    if (!leads[i].status)     leads[i].status = "new";
    if (!leads[i].assignedTo) leads[i].assignedTo = "";
    if (!leads[i].project)    leads[i].project = "";
    if (!leads[i].staffNotes) leads[i].staffNotes = "";
    if (!leads[i].details)    leads[i].details = leads[i].notes || "";
    if (!leads[i].services)   leads[i].services = [];
    if (!leads[i].visits)     leads[i].visits = [];
    if (!leads[i].entries)    leads[i].entries = [];
    if (!leads[i].type)       leads[i].type = "Quote";
  }
  saveList(ENQUIRY_KEY, leads);
}


/* ---------- 5. Resetting the data ---------- */
// used by the "Reset demo data" button in the CRM

function resetDatabase() {
  localStorage.removeItem("gc-staff");
  localStorage.removeItem(ENQUIRY_KEY);
  localStorage.removeItem("gc-db-ready");
  setUpDatabase();
}
