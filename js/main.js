/* ==========================================================
   Get Construction - main.js (every website page)

   1. Background video that moves as you scroll + progress bar
   2. Blocks fading in as you scroll down
   3. Cards tilting towards the mouse
   4. Mobile menu button
   5. Start everything when the page has loaded
   ========================================================== */


/* ---------- 1. Background video + progress bar ---------- */
// 0 at the top of the page, 1 at the botom. The video and the red bar follow this.

function updateVideo() {
  let video = document.getElementById("bg-video");
  let bar = document.getElementById("scroll-bar");
  let scrollable = document.documentElement.scrollHeight - window.innerHeight;
  let progress = 0;
  if (scrollable > 0) {
    progress = window.scrollY / scrollable;
  }

  bar.style.width = (progress * 100) + "%";

  // only move the video once it has loded, has finished its last jump,
  // and isn't already in the right place
  if (video.duration && !video.seeking) {
    let target = progress * (video.duration - 0.05);
    if (Math.abs(video.currentTime - target) > 0.05) {
      video.currentTime = target;
    }
  }
}


/* ---------- 2. Fade in on scroll ---------- */
// Each block gets class "reveal" (invisible). When its top edge comes onto
// the screen it gets class "in", which plays the "rise" animation in the CSS.

function setUpReveal() {
  let blocks = $("#main > *, #main .grid-auto > *");
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].id === "gal-list") {
      continue;   // the galery has its own slide-in
    }
    blocks[i].classList.add("reveal");
    blocks[i].style.animationDelay = (i % 3) * 90 + "ms";   // 0, 90, 180ms...
  }
}

function revealOnScroll() {
  let bottom = window.innerHeight - 40;

  let blocks = document.getElementsByClassName("reveal");
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].getBoundingClientRect().top < bottom) {
      blocks[i].classList.add("in");
    }
  }

  // gallery photos slide in from the sides
  let photos = document.getElementsByClassName("gal-figure");
  for (let i = 0; i < photos.length; i++) {
    if (photos[i].getBoundingClientRect().top < bottom) {
      photos[i].classList.add("in-view");
    }
  }
}


/* ---------- 3. Card tilt ---------- */
// x and y go from -0.5 to 0.5 depending on where the mouse is on the card

function setUpTilt() {
  $("[data-tilt]").on("mousemove", function (event) {
    let box = this.getBoundingClientRect();
    let x = (event.clientX - box.left) / box.width - 0.5;
    let y = (event.clientY - box.top) / box.height - 0.5;
    this.style.transform = "perspective(900px) rotateY(" + (x * 10) + "deg) rotateX(" + (-y * 10) + "deg) translate3d(0,-4px,12px)";
  });

  $("[data-tilt]").on("mouseleave", function () {
    this.style.transform = "";
  });
}


/* ---------- 4. Mobile menu ---------- */

function setUpMenu() {
  $("#nav-toggle").on("click", function () {
    let isOpen = $(this).attr("aria-expanded") === "true";
    $(this).attr("aria-expanded", !isOpen);
    $("#main-nav").toggleClass("open");
  });

  // close the menu after a link is clikced
  $("#main-nav a").on("click", function () {
    $("#main-nav").removeClass("open");
    $("#nav-toggle").attr("aria-expanded", "false");
  });
}


/* ---------- 5. Start ---------- */

$(document).ready(function () {
  document.getElementById("bg-video").onloadedmetadata = updateVideo;
  document.getElementById("bg-video").onseeked = updateVideo;   // catch up if still scrolling

  setUpReveal();
  setUpTilt();
  setUpMenu();

  $(window).on("scroll resize", function () {
    updateVideo();
    revealOnScroll();
  });
  updateVideo();
  revealOnScroll();

  document.getElementById("year").innerHTML = new Date().getFullYear();
});
