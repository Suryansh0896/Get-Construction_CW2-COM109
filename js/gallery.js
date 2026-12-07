/* ==========================================================
   Get Construction - gallery.js (gallery.html)

   1. Filtering the photos (jQuery)
   2. Events

   The chosen filter is saved in sessionStorage, so it's
   remembered if you leave the page and come back.
   ========================================================== */


/* ---------- 1. Filtering the photos ---------- */

function filterGallery(category, speed) {
  let shown = 0;

  // buttons: mark the chosen one and move the red dot to it
  $(".gal-filter").attr("aria-pressed", "false");
  $(".gal-filter .dot").remove();
  $(".gal-filter[data-gal-filter='" + category + "']").attr("aria-pressed", "true").append('<span class="dot"></span>');

  // photos: fade in the ones that match, fade out the rest
  $(".gal-figure").each(function () {
    if (category === "All" || $(this).attr("data-cat") === category) {
      // every secnod photo is flipped, so they keep swapping sides
      if (shown % 2 === 1) {
        $(this).addClass("flip");
      } else {
        $(this).removeClass("flip");
      }
      shown++;
      $(this).removeClass("in-view").fadeIn(speed);
    } else {
      $(this).fadeOut(speed);
    }
  });

  // tell screen reader users how many photos are showing
  if (shown === 1) {
    $("#gal-status").text("Showing 1 photo");
  } else {
    $("#gal-status").text("Showing " + shown + " photos");
  }

  sessionStorage.setItem("gc-gallery-filter", category);

  // after the fade, slide in the photos that are on screen (main.js)
  setTimeout(revealOnScroll, speed + 20);
}


/* ---------- 2. Events ---------- */

$(document).ready(function () {
  $(".gal-filter").on("click", function () {
    filterGallery($(this).attr("data-gal-filter"), 250);
  });

  // use the saved filter, if there is one and it's still a real button
  let saved = sessionStorage.getItem("gc-gallery-filter");
  if (saved === null || $(".gal-filter[data-gal-filter='" + saved + "']").length === 0) {
    saved = "All";
  }
  filterGallery(saved, 0);
});
