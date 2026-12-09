const playButton = document.querySelector(".video-overlay[data-video]");
playButton?.addEventListener("click", () => {
  const frame = document.createElement("iframe");
  frame.title = playButton.getAttribute("aria-label").replace(/^Play /, "");
  frame.src = `https://www.youtube-nocookie.com/embed/${playButton.dataset.video}?autoplay=1&cc_load_policy=1`;
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.allowFullscreen = true;
  document.getElementById("heroVideo").replaceChildren(frame);
  frame.focus();
});
