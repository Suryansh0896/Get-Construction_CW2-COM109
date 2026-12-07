/* ==========================================================
   Get Construction - faq.js (faq.html)

   Each question is a <details> element, so it opens and
   closes without JavaScript. jQuery adds:
   - only one answer open at a time
   - the answer slides down when opened
   - the last opened question is saved in sessionStorage
   ========================================================== */

$(document).ready(function () {
  let questions = $("#faq-list details");

  questions.on("toggle", function () {
    if (!this.open) {
      return;
    }
    questions.not(this).removeAttr("open");            // close the others
    $(this).find(".faq-answer").hide().slideDown(220);  // slide the answer in
    sessionStorage.setItem("gc-faq-open", questions.index(this));
  });

  // open the question the visiter last looked at
  let last = sessionStorage.getItem("gc-faq-open");
  if (last !== null) {
    questions.eq(Number(last)).attr("open", "");
  }
});
