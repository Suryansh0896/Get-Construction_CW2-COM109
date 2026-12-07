/* ==========================================================
   Get Construction - storage.js (every page, website and CRM)

   1. Saving and loading lists (localStorage + JSON)
   2. Adding a new enquiry
   3. Checking form values (name, email, phone, postcode)
   4. Making text safe for innerHTML
   ========================================================== */

const ENQUIRY_KEY = "gc-enquiries";


/* ---------- 1. Saving and loading lists ---------- */
// localStroage can only store text, so arrays are turned into JSON text first

function loadList(key) {
  let text = localStorage.getItem(key);
  if (text === null) {
    return [];
  }
  return JSON.parse(text);
}

function saveList(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}


/* ---------- 2. Adding a new enquiry ---------- */

// makes a refrence like GC-4821 that isn't already used
function makeReference(list) {
  let ref = "";
  let taken = true;
  while (taken) {
    ref = "GC-" + (Math.floor(Math.random() * 9000) + 1000);
    taken = false;
    for (let i = 0; i < list.length; i++) {
      if (list[i].ref === ref) {
        taken = true;
      }
    }
  }
  return ref;
}

// saves a quote request to the database, newest first
function addEnquiry(enquiry) {
  let list = loadList(ENQUIRY_KEY);
  enquiry.ref = makeReference(list);
  enquiry.sentAt = new Date().toLocaleString("en-GB");
  // fields the staff use in the CRM
  enquiry.status = "new";
  enquiry.assignedTo = "";
  enquiry.project = "";
  enquiry.staffNotes = "";
  enquiry.visits = [];
  enquiry.entries = [];
  list.unshift(enquiry);
  saveList(ENQUIRY_KEY, list);
  return enquiry;
}


/* ---------- 3. Checking form values ---------- */

// "BR1 2AB" -> "BR12AB"
function removeSpaces(text) {
  return text.split(" ").join("");
}

// true if every charecter is a number 0-9
function isDigits(text) {
  if (text === "") {
    return false;
  }
  for (let i = 0; i < text.length; i++) {
    if (text[i] < "0" || text[i] > "9") {
      return false;
    }
  }
  return true;
}

// true if the character is a letter A-Z
function isLetter(character) {
  let upper = character.toUpperCase();
  return upper >= "A" && upper <= "Z";
}

// name: at least 2 characters and no numbers
function isValidName(name) {
  if (name.length < 2) {
    return false;
  }
  for (let i = 0; i < name.length; i++) {
    if (isDigits(name[i])) {
      return false;
    }
  }
  return true;
}

// email: one @ with something before it, a dot after it, and no spaces
function isValidEmail(email) {
  let at = email.indexOf("@");
  let lastDot = email.lastIndexOf(".");
  if (at < 1) return false;                         // nothing before the @
  if (at !== email.lastIndexOf("@")) return false;  // more than one @
  if (lastDot < at + 2) return false;               // no dot after the @
  if (lastDot > email.length - 3) return false;     // ending too short, e.g. ".c"
  if (email.indexOf(" ") !== -1) return false;      // has a space
  return true;
}

// UK phone: 11 digits starting with 0, or +44 then 10 digits
function isValidPhone(phone) {
  let number = removeSpaces(phone);
  if (number.indexOf("+44") === 0) {
    number = "0" + number.substring(3);
  }
  return number.length === 11 && number[0] === "0" && isDigits(number);
}

// UK postcode, e.g. BR1 2AB or SW1A 1AA
// last 3 characters: number, letter, letter
// first part: starts with a letter and has a number in it
function isValidPostcode(postcode) {
  let code = removeSpaces(postcode).toUpperCase();
  if (code.length < 5 || code.length > 7) {
    return false;
  }
  let firstPart = code.substring(0, code.length - 3);
  let lastPart = code.substring(code.length - 3);

  if (!isDigits(lastPart[0]) || !isLetter(lastPart[1]) || !isLetter(lastPart[2])) {
    return false;
  }
  if (!isLetter(firstPart[0])) {
    return false;
  }
  let hasNumber = false;
  for (let i = 0; i < firstPart.length; i++) {
    if (isDigits(firstPart[i])) {
      hasNumber = true;
    }
  }
  return hasNumber;
}

// "br12ab" -> "BR1 2AB"
function formatPostcode(postcode) {
  let code = removeSpaces(postcode).toUpperCase();
  return code.substring(0, code.length - 3) + " " + code.substring(code.length - 3);
}


/* ---------- 4. Making text safe for innerHTML ---------- */
// stops somthing typed like <b>hi</b> turning into real HTML on the page

function escapeHtml(text) {
  let safe = String(text);
  safe = safe.split("&").join("&amp;");
  safe = safe.split("<").join("&lt;");
  safe = safe.split(">").join("&gt;");
  safe = safe.split('"').join("&quot;");
  return safe;
}
