
(()=>{
 const root=document.documentElement
 let button=document.querySelector('#season')
 button.setAttribute('role','switch')
 button.setAttribute('aria-label','Light mode')
 button.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24">
   <circle cx="12" cy="12" r="4.3"/>
   <path d="M12 1.5v2.3m0 16.4v2.3M1.5 12h2.3m16.4 0h2.3M4.6 4.6l1.6 1.6m11.6 11.6 1.6 1.6M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>
 </svg><svg aria-hidden="true" viewBox="0 0 24 24">
   <path d="M20.8 14.1A9.1 9.1 0 0 1 9.9 3.2 9.1 9.1 0 1 0 20.8 14.1Z"/>
 </svg><span aria-hidden="true"></span>`
 function apply(light){
   root.classList.toggle('winter',light)
   button.setAttribute('aria-checked',String(light))
   button.title=light?'Switch to dark mode':'Switch to light mode'

 }
 try{apply(localStorage.getItem('portfolio-theme')!=='dark')}catch{apply(true)}
 button.onclick=()=>{
   const light=!root.classList.contains('winter')
   apply(light)
   localStorage.setItem('portfolio-theme',light?'light':'dark')
 }
})();

const STORAGE_KEY = "writers-block-draft";
const SETTINGS_KEY = "writers-block-settings";
const ZERO_WIDTH_SPACE = "\u200B";

const prompts = [
  "Finish this sentence. “I almost didn’t go, but…”",
  "What’s the first sound you heard this morning? Start there.",
  "“Nobody told me that growing up would mean…”",
  "Describe the last photo you took. What happened a minute before it?",
  "Write the text you typed out and never sent.",
  "“The last time I felt completely at home, I was…”",
  "Pick one thing on your desk. How did it end up here?",
  "“I wish I could spend one more afternoon…”",
  "Write down the last thing someone said that made you laugh. Who was there?",
  "Take me through the front door of the house you grew up in. What’s on the left?",
  "“I used to think I wanted…”",
  "What’s a tiny thing someone did for you that they probably forgot?",
  "“If I had tomorrow completely to myself, I’d start by…”",
  "Write three things you’ve been putting off. Pick one and say why.",
  "“I knew the date was going badly when…”",
  "Describe a meal you still think about. Start with who sat across from you.",
  "“The first lie I remember telling was…”",
  "Write the first line of a letter to someone you miss.",
  "“We were halfway home when we realized…”",
  "What would you tell a friend if they asked how you’re really doing?",
];
let remaining = [];

const elements = {
  editor: document.querySelector("#editor"),
  editorFrame: document.querySelector("#editor-frame"),
  editorShell: document.querySelector(".editor-shell"),
  wordCount: document.querySelector("#word-count"),
  characterCount: document.querySelector("#character-count"),
  saveStatus: document.querySelector("#save-status"),
  promptText: document.querySelector("#prompt-text"),
  paperStyle: document.querySelector("#paper-style"),
  fontStyle: document.querySelector("#font-style"),
  intention: document.querySelector("#session-intention"),
  shufflePrompt: document.querySelector("#shuffle-prompt"),
  exportDraft: document.querySelector("#export-draft"),
  clearDraft: document.querySelector("#clear-draft"),
  immersiveToggle: document.querySelector("#immersive-toggle"),
  sessionDuration: document.querySelector("#session-duration"),
};

const state = {
  mode: "muse",
  saveTimeout: null,
  timerInterval: null,
  sessionStartedAt: Date.now(),
  isImmersive: false,
};

function getEditorText() {
  return elements.editor.innerText.replace(/\u200B/g, "");
}

function getSelectionRange() {
  const selection = window.getSelection();
  if (!selection || !selection.rangeCount) {
    return null;
  }

  const range = selection.getRangeAt(0);
  return elements.editor.contains(range.startContainer) ? range : null;
}

function focusEditorAtEnd() {
  elements.editor.focus();
  const range = document.createRange();
  range.selectNodeContents(elements.editor);
  range.collapse(false);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function placeCaretInTextNode(node, offset = 0) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function getClosestByClass(node, className) {
  if (!node) {
    return null;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    return node.closest(`.${className}`);
  }

  return node.parentElement ? node.parentElement.closest(`.${className}`) : null;
}

function updateCounts() {
  const text = getEditorText();
  updateReview();
  elements.clearDraft.disabled = document.querySelector("#dictate").getAttribute("aria-pressed")==="true" || !text.trim();
  const words = text.trim().match(/\S+/g);
  const count = words?.length || 0;
  elements.wordCount.textContent = count + (count === 1 ? " word" : " words");
  elements.characterCount.textContent = text.length;
}

function updateSessionTimer() {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - state.sessionStartedAt) / 1000));
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  if (hours > 0) {
    elements.sessionDuration.textContent = `${String(hours).padStart(2, "0")}:${String(
      minutes
    ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    return;
  }

  elements.sessionDuration.textContent = `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;
}

function startSessionTimer() {
  window.clearInterval(state.timerInterval);
  updateSessionTimer();
  state.timerInterval = window.setInterval(updateSessionTimer, 1000);
}

function shufflePrompt() {
  if (!remaining.length) remaining = [...prompts];
  let i = Math.floor(Math.random() * remaining.length);
  if (remaining[i] === elements.promptText.textContent) i = (i + 1) % remaining.length;
  elements.promptText.textContent = remaining.splice(i, 1)[0];
  elements.editor.focus();
}

const inspiration = document.querySelector("#inspiration");
const promptPanel = document.querySelector("#prompt");
function togglePrompt() {
  promptPanel.hidden = !promptPanel.hidden;
  inspiration.setAttribute("aria-expanded", String(!promptPanel.hidden));
  if (!promptPanel.hidden) shufflePrompt();
  else elements.editor.focus();
}
inspiration.onclick = togglePrompt;
document.querySelector("#dismiss").onclick = togglePrompt;

function queueSave() {
  dirty = true;
  elements.saveStatus.textContent = "Saving...";
  window.clearTimeout(state.saveTimeout);
  state.saveTimeout = window.setTimeout(saveDraft, 220);
}

const prefix = "writers-block:page:";
const activeKey = "writers-block:open";
let pageId = localStorage.getItem(activeKey) || "original";
let pageTitle = "";
let dirty = false;
const readPage = id => JSON.parse(localStorage.getItem(prefix + id) || "null");

function saveDraft() {
  clearTimeout(state.saveTimeout);
  try {
    const previous = readPage(pageId);
    const preview = elements.editor.querySelector(".live-ink");
    const copy = preview ? elements.editor.cloneNode(true) : elements.editor;
    if (preview) copy.querySelector(".live-ink").remove();
    const html = copy.innerHTML;
    const page = {
      html, title:pageTitle, text:preview ? recording.prior : getEditorText(),
      updated:previous?.html === html ? previous.updated : Date.now(),
      paperStyle:elements.paperStyle.value, fontStyle:elements.fontStyle.value,
      intention:elements.intention.value, sessionStartedAt:state.sessionStartedAt,
      typewriterVersion:1
    };
    localStorage.setItem(prefix + pageId,JSON.stringify(page));
    localStorage.setItem(activeKey,pageId);
    elements.saveStatus.textContent = "Saved locally";
    elements.saveStatus.classList.remove("failed");
    dirty = false;
    return true;
  } catch {
    elements.saveStatus.classList.add("failed");
    elements.saveStatus.textContent = "Save failed · Export a copy";
    return false;
  }
}

let reviewing = false;
let currentMark = null;
const second = document.querySelector("#second");
const review = document.querySelector("#review");
const progress = document.querySelector("#progress");
const reviewTools = document.querySelector("#review-tools");
const flow = document.querySelector("#flow");
flow.onchange = () => {
  state.mode = flow.checked ? "flow" : "muse";
};

// Search across styled spans and line breaks, including a restored draft
// where the browser places the caret on the editor rather than a text node.
function offerCorrection({text,start,end}) {
  const token = text.data.slice(start,end);
  const match = token.match(/^[^a-zA-Z0-9]*([a-zA-Z]+(?:[’'][a-zA-Z]+)*)[^a-zA-Z0-9]*$/);
  if (!match || match[1].length > 48 || !window.spelled || spelled(match[1].replaceAll("’","'"))) return false;
  const word = document.createRange();
  const at = start + token.indexOf(match[1]);
  word.setStart(text,at);
  word.setEnd(text,at+match[1].length);
  checkSpelling(true,word);
  return true;
}

function markWord(forward) {
  const range = getSelectionRange();
  if (!range) return;
  if (!range.collapsed) {
    const selected = [];
    const nodes = document.createTreeWalker(elements.editor,NodeFilter.SHOW_TEXT);
    let part;
    while ((part = nodes.nextNode())) {
      if (!range.intersectsNode(part)) continue;
      for (const match of part.data.matchAll(/[^\s\u200B]+/gu)) {
        const start = match.index, end = start + match[0].length;
        if ((part === range.startContainer && end <= range.startOffset) ||
            (part === range.endContainer && start >= range.endOffset)) continue;
        selected.push({text:part,start,end});
      }
    }
    if (selected.length === 1 && offerCorrection(selected[0])) return;
    let last;
    for (const word of selected.reverse()) {
      const run = ribbon(word.text,word.start,word.end);
      if (!last) last = run;
    }
    if (last) {
      const spacer = document.createTextNode(ZERO_WIDTH_SPACE);
      last.after(spacer);
      placeCaretInTextNode(spacer,1);
      updateReview();
      queueSave();
    }
    return;
  }
  const walker = document.createTreeWalker(elements.editor, NodeFilter.SHOW_TEXT);
  let left, right, inside, node;
  search: while ((node = walker.nextNode())) {
    for (const match of node.data.matchAll(/[^\s\u200B]+/gu)) {
      const start = match.index, end = start + match[0].length;
      const word = { node, start, end };
      if (range.comparePoint(node, end) < 0 ||
          (range.collapsed && range.startContainer === node && range.startOffset === end)) {
        left = word;
      } else if (range.comparePoint(node, start) > 0 ||
                 (range.collapsed && range.startContainer === node && range.startOffset === start)) {
        right = word;
        break search;
      } else {
        inside = word;
        break search;
      }
    }
  }
  const target = inside || (forward ? right || left : left || right);
  if (!target) return;
  const { node: text, start, end } = target;
  if (offerCorrection({text,start,end})) return;
  const caret = range.startContainer === text ? range.startOffset : null;
  const trailing = range.startContainer === text && range.startOffset > end ? range.startOffset-end : 0;
  const run = ribbon(text,start,end);
  if (inside && caret !== null && caret > start && caret < end && range.collapsed) {
    placeCaretInTextNode(run.firstChild, caret - start);
  } else {
    const before = !inside && target === right;
    let spacer = before ? run.previousSibling : run.nextSibling;
    if (spacer?.nodeType !== Node.TEXT_NODE) {
      spacer = document.createTextNode("");
      if (before) run.before(spacer);
      else run.after(spacer);
    }
    if (before) {
      if (!spacer.data.endsWith(ZERO_WIDTH_SPACE)) spacer.appendData(ZERO_WIDTH_SPACE);
      placeCaretInTextNode(spacer, spacer.length - 1);
    } else {
      if (!spacer.data.startsWith(ZERO_WIDTH_SPACE)) spacer.insertData(0, ZERO_WIDTH_SPACE);
      placeCaretInTextNode(spacer, Math.min(spacer.length, trailing + (spacer === text ? 0 : 1)));
    }
  }
  updateReview();
  queueSave();
}

function ribbon(text,start,end) {
  let run = text.parentElement.closest(".ribbon");
  if (!run) {
    const word = document.createRange();
    word.setStart(text,start);
    word.setEnd(text,end);
    run = document.createElement("span");
    run.className = "ribbon";
    word.surroundContents(run);
  }
  run.getAnimations().forEach(animation => animation.cancel());
  const red = getComputedStyle(elements.editor).getPropertyValue("--ribbon").trim();
  run.animate([{color:red},{color:red,offset:.55},{color:getComputedStyle(elements.editor).color}],
    {duration:1800});
  return run;
}

function marks() {
  return [...elements.editor.querySelectorAll(".ribbon")].filter(el =>
    el.textContent.replaceAll(ZERO_WIDTH_SPACE,"").trim());
}

function updateReview() {
  const words = marks();
  second.textContent = reviewing ? "Back to writing" : "Second draft" + (words.length ? " · " + words.length : "");
  if (!reviewing) return;
  if (!words.includes(currentMark)) currentMark = words[0] || null;
  reviewTools.hidden = !words.length;
  document.querySelector("#prev-mark").disabled = document.querySelector("#next-mark").disabled = words.length < 2;
  progress.textContent = words.length ? "Editing · " + (words.indexOf(currentMark)+1) + " of " + words.length :
    "No marked words left. You can edit freely.";
  if (CSS.highlights) {
    CSS.highlights.delete("current-word");
    if (currentMark) {
      const range = document.createRange();
      range.selectNodeContents(currentMark);
      CSS.highlights.set("current-word",new Highlight(range));
    }
  }
}

function jumpTo(mark) {
  currentMark = mark;
  updateReview();
  elements.editor.focus({preventScroll:true});
  if (!currentMark) return;
  const range = document.createRange();
  range.selectNodeContents(currentMark);
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  requestAnimationFrame(() => {
    if (!currentMark || !reviewing) return;
    const rect = currentMark.getBoundingClientRect();
    paperView.scrollTop += rect.top + rect.height/2 - innerHeight/2;
  });
}

function setReview(on) {
  reviewing = on;
  review.hidden = !on;
  second.setAttribute("aria-expanded",String(on));
  elements.editor.classList.toggle("reviewing",on);
  flow.disabled = on;
  currentMark = null;
  CSS.highlights?.delete("current-word");
  closeCheck(false);
  updateReview();
  if (on && currentMark) jumpTo(currentMark);
  else focusEditorAtEnd();
}

second.onclick = () => setReview(!reviewing);
for (const [id,step] of [["prev-mark",-1],["next-mark",1]]) {
  document.getElementById(id).onclick = () => {
    const words = marks();
    jumpTo(words[(words.indexOf(currentMark)+step+words.length)%words.length]);
  };
}
document.querySelector("#resolve").onclick = () => {
  if (!currentMark) return;
  const index = marks().indexOf(currentMark);
  currentMark.replaceWith(...currentMark.childNodes);
  const remaining = marks();
  jumpTo(remaining[index] || remaining[0]);
  saveDraft();
};
elements.editor.addEventListener("click", event => {
  if (reviewing && event.target.closest(".ribbon")) {
    currentMark = event.target.closest(".ribbon");
    updateReview();
  }
});

function exportDraft() {
  const blob = new Blob([getEditorText()], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = URL.createObjectURL(blob);
  link.download = (pageTitle || `writers-block-${stamp}`) + ".txt";
  link.click();
  URL.revokeObjectURL(link.href);
}

function resetSessionClock() {
  state.sessionStartedAt = Date.now();
  updateSessionTimer();
}

const recovery = document.querySelector("#recovery");
let backupKey = recoveryKey();
function recoveryKey() { return "writers-block-scrapped" + (pageId === "original" ? "" : ":" + pageId); }
const restore = document.querySelector("#restore");

function animateScrap() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frame = elements.editorFrame;
  const sheet = frame.cloneNode(true);
  sheet.removeAttribute("id");
  sheet.firstElementChild.removeAttribute("id");
  sheet.firstElementChild.removeAttribute("contenteditable");
  sheet.className = "scrapped";
  sheet.inert = true;
  sheet.setAttribute("aria-hidden", "true");
  const rect = frame.getBoundingClientRect();
  const page = frame.parentElement.getBoundingClientRect();
  sheet.style.cssText = `left:${rect.left}px;top:${Math.max(rect.top,page.top)}px;width:${rect.width}px;height:${page.bottom - Math.max(rect.top,page.top)}px`;
  sheet.firstElementChild.style.marginTop = Math.min(0,rect.top-page.top) + "px";
  const ink = sheet.firstElementChild.cloneNode(true);
  ink.className = "cross-out";
  sheet.append(ink);
  document.body.append(sheet);
  sheet.addEventListener("animationend", event => {
    if (event.target === sheet) sheet.remove();
  });
  setTimeout(() => sheet.remove(), 1300);
}

function snapshot() {
  return JSON.stringify({ html: elements.editor.innerHTML, started: state.sessionStartedAt });
}

function forgetPage() {
  sessionStorage.removeItem(backupKey);
  recovery.hidden = true;
}

function clearDraft() {
  if (!getEditorText().trim()) return;
  sessionStorage.setItem(backupKey, snapshot());
  if (reviewing) setReview(false);
  animateScrap();
  elements.editor.replaceChildren();
  resetSessionClock();
  updateCounts();
  saveDraft();
  recovery.hidden = false;
  recovery.querySelector("span").textContent = "Page scrapped";
  restore.textContent = "Undo";
  elements.editorFrame.parentElement.scrollTop = 0;
  focusEditorAtEnd();
}

restore.onclick = () => {
  const previous = JSON.parse(sessionStorage.getItem(backupKey));
  if (!previous) return;
  if (getEditorText().trim()) {
    sessionStorage.setItem(backupKey, snapshot());
    recovery.querySelector("span").textContent = "Page restored";
    restore.textContent = "Swap pages";
  } else forgetPage();
  elements.editor.innerHTML = previous.html;
  state.sessionStartedAt = previous.started;
  updateSessionTimer();
  updateCounts();
  saveDraft();
  focusEditorAtEnd();
};
document.querySelector("#forget").onclick = forgetPage;
recovery.hidden = !sessionStorage.getItem(backupKey);

function setPaperStyle(style) {
  elements.editorFrame.dataset.paper = style;
  queueSave();
}

function setFontStyle(style) {
  elements.editorFrame.dataset.font = style;
  queueSave();
}

function setImmersiveState(isImmersive) {
  state.isImmersive = isImmersive;
  document.body.classList.toggle("is-immersive", isImmersive);
  elements.editorShell.classList.toggle("is-immersive", isImmersive);
  elements.immersiveToggle.textContent = isImmersive ? "Exit focus" : "Focus";

}

async function toggleImmersiveMode() {
  const nextState = !state.isImmersive;
  setImmersiveState(nextState);

  if (nextState && document.documentElement.requestFullscreen) {
    try {
      await document.documentElement.requestFullscreen();
    } catch (error) {
      // The overlay layout still works even if fullscreen is rejected.
    }
  }

  if (!nextState && document.fullscreenElement && document.exitFullscreen) {
    try {
      await document.exitFullscreen();
    } catch (error) {
      // Ignore fullscreen exit errors and keep the inline immersive overlay.
    }
  }

  elements.editor.focus();
}

function syncImmersiveState() {
  if (!document.fullscreenElement && state.isImmersive) {
    setImmersiveState(false);
  }
}

function loadState() {
  const page = readPage(pageId);
  pageTitle = page?.title || "";
  const savedDraft = page?.html ?? localStorage.getItem(STORAGE_KEY);
  const savedSettings = page || JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");

  if (savedDraft) {
    if (page || savedDraft.includes("<")) {
      elements.editor.innerHTML = savedDraft;
    } else {
      elements.editor.textContent = savedDraft;
    }
  }

  if (savedSettings.paperStyle) {
    elements.paperStyle.value = savedSettings.paperStyle;
    elements.editorFrame.dataset.paper = savedSettings.paperStyle;
  }

  if (savedSettings.typewriterVersion && savedSettings.fontStyle) {
    elements.fontStyle.value = savedSettings.fontStyle;
    elements.editorFrame.dataset.font = savedSettings.fontStyle;
  }

  if (savedSettings.intention) {
    elements.intention.value = savedSettings.intention;
  }

  state.sessionStartedAt =
    typeof savedSettings.sessionStartedAt === "number"
      ? savedSettings.sessionStartedAt
      : Date.now();

  flow.checked = false;
  state.mode = "muse";
  // Preserve words flagged by the earlier per-word size effect.
  for (const old of elements.editor.querySelectorAll(".muse-run")) {
    if (old.dataset.scale && !/\s/.test(old.textContent.trim())) old.classList.add("ribbon");
    old.classList.remove("muse-run");
    old.style.removeProperty("font-size");
  }
  updateCounts();
}

function handleEditorInput() {
  updateCounts();
  queueSave();
}

function handleBeforeInput(event) {
  if (!panel.hidden) closeCheck(false);
  if (reviewing || state.mode === "flow" || event.isComposing) return;
  if (event.inputType.startsWith("delete") || event.inputType === "historyUndo") {
    event.preventDefault();
    markWord(event.inputType.includes("Forward"));
  }
}

function handleKeydown(event) {
  if (!panel.hidden && (event.key === "Delete" || event.key === "Backspace")) closeCheck(false);
  if (reviewing || state.mode === "flow" || event.isComposing) return;
  if (event.key === "Backspace" || event.key === "Delete" ||
      ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z")) {
    event.preventDefault();
    markWord(event.key === "Delete");
  }
}

elements.paperStyle.addEventListener("change", (event) => {
  setPaperStyle(event.target.value);
});

elements.fontStyle.addEventListener("change", (event) => {
  setFontStyle(event.target.value);
});

elements.intention.addEventListener("input", queueSave);
elements.shufflePrompt.addEventListener("click", shufflePrompt);
elements.exportDraft.addEventListener("click", exportDraft);
elements.clearDraft.addEventListener("click", clearDraft);
elements.immersiveToggle.addEventListener("click", toggleImmersiveMode);

elements.editor.addEventListener("paste",event=>{
  event.preventDefault();
  document.execCommand("insertText",false,event.clipboardData.getData("text/plain"));
});
elements.editor.addEventListener("drop",event=>event.preventDefault());
elements.editor.addEventListener("beforeinput", handleBeforeInput);
elements.editor.addEventListener("keydown", handleKeydown);
elements.editor.addEventListener("input", handleEditorInput);

document.addEventListener("fullscreenchange", syncImmersiveState);
window.addEventListener("pagehide", () => { if (dirty) saveDraft(); });

loadState();
if (!readPage(pageId) && saveDraft()) {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SETTINGS_KEY);
}
startSessionTimer();
const settings = document.querySelector("details");
document.addEventListener("click", event => {
  if (!settings.contains(event.target)) settings.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || document.querySelector("#book").open) return;
  settings.open = false;
  if (state.isImmersive) toggleImmersiveMode();
  elements.editor.focus();
});
if (window.matchMedia("(pointer: fine)").matches) focusEditorAtEnd();

// Short, filtered noise bursts for the type bar and its quieter rebound.
const keys = document.querySelector("#keys");
keys.checked = localStorage.getItem("writers-block-keys") !== "off";
let audioContext, keyBuffer;
function keyClick(space = false) {
  if (!keys.checked || !window.AudioContext) return;
  if (!audioContext) {
    audioContext = new AudioContext();
    keyBuffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * .065), audioContext.sampleRate);
    const samples = keyBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
  }
  const context = audioContext;
  if (context.state === "suspended") context.resume().catch(() => {});
  const now = context.currentTime;
  const pitch = (space ? .65 : 1) * (.93 + Math.random() * .14);
  for (const [delay, hz, volume] of [[0, 2300, .065], [.003, 590, .12], [.027, 1250, .033]]) {
    const source = context.createBufferSource();
    source.buffer = keyBuffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz * pitch;
    filter.Q.value = 1.1;
    const gain = context.createGain();
    const t = now + delay;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + .001);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .048);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(t);
  }
}
keys.onchange = () => {
  localStorage.setItem("writers-block-keys", keys.checked ? "on" : "off");
  if (keys.checked) keyClick();
};
elements.editor.addEventListener("keydown", event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  if (event.key.length === 1 || ["Enter","Backspace","Delete"].includes(event.key))
    keyClick(event.key === " " || event.key === "Enter");
});

// Leave enough paper on both sides for even the first and last lines.
const paperView = elements.editorFrame.parentElement;
let centerFrame;
function centerLine() {
  cancelAnimationFrame(centerFrame);
  centerFrame = requestAnimationFrame(() => {
    const range = getSelectionRange();
    if (!range?.collapsed || document.activeElement !== elements.editor) return;
    let box = range.getBoundingClientRect();
    if (!box.height) {
      const start = range.startContainer;
      const block = start.nodeType === 1 ? start : start.parentElement;
      const probe = range.cloneRange();
      if (start.nodeType === 1 && start.childNodes[range.startOffset - 1]) {
        probe.selectNodeContents(start.childNodes[range.startOffset - 1]);
        const rects = probe.getClientRects();
        box = rects[rects.length - 1] || box;
      }
      if (!box.height) {
        const style = getComputedStyle(elements.editor);
        const top = block.getBoundingClientRect().top;
        box = {top:top + (block === elements.editor ? parseFloat(style.paddingTop) : 0),
               height:parseFloat(style.lineHeight)};
      }
    }
    const delta = box.top + box.height / 2 - innerHeight / 2;
    if (Math.abs(delta) > 1) paperView.scrollTop += delta;
  });
}
function sizePaper() {
  const bounds = paperView.getBoundingClientRect();
  const middle = innerHeight / 2;
  const style = document.documentElement.style;
  style.setProperty("--lead", Math.max(48,middle - bounds.top) + "px");
  style.setProperty("--tail", Math.max(48,bounds.bottom - middle) + "px");
  centerLine();
}
new ResizeObserver(sizePaper).observe(paperView);
window.addEventListener("resize", sizePaper);
elements.editor.addEventListener("input", centerLine);
elements.editor.addEventListener("keydown", centerLine);
elements.editor.addEventListener("focus", centerLine);
elements.editor.addEventListener("pointerup", centerLine);
elements.editor.addEventListener("beforeinput", centerLine);
document.fonts.ready.then(sizePaper);
sizePaper();

const panel = document.querySelector("#corrections");
const choices = document.querySelector("#choices");
const issue = document.querySelector("#issue");
const skip = document.querySelector("#skip");
let worker, checkId = 0, pending = [], savedCaret;
function closeCheck(refocus = true) {
  checkId++;
  panel.hidden = true;
  CSS.highlights?.delete("typo");
  if (!refocus) return;
  elements.editor.focus();
  if (savedCaret && elements.editor.contains(savedCaret.startContainer)) {
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(savedCaret);
  }
  centerLine();
}
function nextIssue() {
  CSS.highlights?.delete("typo");
  skip.hidden = true;
  choices.replaceChildren();
  issue.textContent = "Checking…";
  worker.postMessage({id:++checkId,words:pending.map(item=>item.toString().replaceAll("’","'"))});
}
function showIssue({data:{id,index,suggestions}}) {
  if (id !== checkId) return;
  if (index < 0) {
    issue.textContent = quickFix ? "No spelling issue found" : "Spelling check complete";
    return;
  }
  pending.splice(0,index);
  const word = pending.shift();
  issue.textContent = word.toString();
  if (CSS.highlights) CSS.highlights.set("typo",new Highlight(word));
  const box = word.getBoundingClientRect();
  paperView.scrollTop += box.top + box.height / 2 - innerHeight / 2;
  for (const suggestion of suggestions) {
    const button = document.createElement("button");
    button.textContent = suggestion;
    button.onclick = () => {
      // Only the marked word changes. Live ranges track subsequent offsets.
      const node = word.startContainer;
      const start = word.startOffset, end = word.endOffset;
      const atWord = savedCaret?.startContainer === node && savedCaret.startOffset >= start && savedCaret.startOffset <= end;
      node.replaceData(start,end-start,suggestion);
      if (atWord) {
        savedCaret.setStart(node,start+suggestion.length);
        savedCaret.collapse(true);
      }
      updateCounts();
      saveDraft();
      if (quickFix) closeCheck(); else nextIssue();
    };
    choices.append(button);
  }
  if (!suggestions.length) issue.textContent += " · No suggestions";
  if (quickFix && !reviewing && state.mode !== "flow") {
    const mark = document.createElement("button");
    mark.textContent = "Mark for later";
    mark.onclick = () => {
      ribbon(word.startContainer,word.startOffset,word.endOffset);
      updateReview();
      saveDraft();
      closeCheck();
    };
    choices.append(mark);
  }
  skip.hidden = quickFix;
  if (quickFix && suggestions.length && choices.firstChild) {
    choices.firstChild.title = "Press Return to accept";
    choices.firstChild.focus({preventScroll:true});
  }
}
let quickFix = false;
function checkSpelling(quick = false, target = null) {
  quickFix = quick === true;
  if (!panel.hidden) return closeCheck();
  savedCaret = getSelectionRange()?.cloneRange();
  pending = [];
  const walker = document.createTreeWalker(elements.editor, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    for (const match of node.data.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)) {
      if (match[0].length > 48) continue;
      const range = document.createRange();
      range.setStart(node,match.index);
      range.setEnd(node,match.index + match[0].length);
      pending.push(range);
    }
  }
  if (quickFix && savedCaret) {
    const nearest = pending.filter(r => savedCaret.comparePoint(r.startContainer,r.startOffset) <= 0).pop();
    pending = nearest ? [nearest] : pending.slice(0,1);
  }
  if (target) pending = [target];
  if (!worker) {
    worker = new Worker("spelling-worker.js");
    worker.onmessage = showIssue;
    worker.onerror = () => { issue.textContent = "Dictionary unavailable"; worker.terminate(); worker = null; };
  }
  panel.hidden = false;
  nextIssue();
}
document.querySelector("#spell").onclick = checkSpelling;
document.querySelector("#close-check").onclick = () => closeCheck();
skip.onclick = nextIssue;
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key === ";") {
    event.preventDefault();
    if (!document.querySelector("#book").open && !recording) checkSpelling(true);
  }
  if (event.key === "Escape" && !panel.hidden) closeCheck();
});
for (const button of [elements.clearDraft,restore]) button.addEventListener("click",()=>{
  closeCheck(false);
  centerLine();
});

const byId = id => document.getElementById(id);
const book = byId("book");
const contents = byId("contents");
const titleField = byId("page-title");
let pages = [], position = 0;
function pageName(page) {
  return page.title || page.text.trim().split("\n")[0].slice(0,58) || "Untitled draft";
}
function showLeaf(next) {
  if (next < 0 || next >= pages.length) return;
  const direction = Math.sign(next-position);
  position = next;
  const page = pages[next];
  contents.selectedIndex = next;
  titleField.value = page.title;
  titleField.placeholder = pageName(page);
  byId("page-date").textContent = new Date(page.updated).toLocaleDateString(undefined,
    {month:"short",day:"numeric",year:"numeric"}) + "  ·  " + (page.text.match(/\S+/g)?.length || 0) + " words";
  const excerpt = byId("excerpt");
  excerpt.textContent = page.text || "A blank page.";
  excerpt.scrollTop = 0;
  byId("page-number").textContent = (next+1) + " / " + pages.length;
  byId("previous").disabled = !next;
  byId("following").disabled = next === pages.length-1;
  byId("resume").textContent = page.id === pageId ? "Keep writing" : "Open draft";
  if (direction && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    byId("leaf").animate([{transform:"perspective(1000px) rotateY("+direction*38+"deg)",opacity:.4},
      {transform:"perspective(1000px) rotateY(0)",opacity:1}],{duration:260,easing:"ease-out"});
  }
}
function openBook() {
  closeCheck(false);
  if (!saveDraft()) return;
  pages = Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>{
    const id = k.slice(prefix.length);
    return {...readPage(id),id};
  }).sort((a,b)=>a.updated-b.updated);
  contents.replaceChildren(...pages.map((page,i)=>new Option((i+1)+". "+pageName(page),page.id)));
  position = pages.findIndex(p=>p.id===pageId);
  book.showModal();
  showLeaf(position);
}
function openPage(id) {
  if (!saveDraft()) return;
  if (id === pageId) { book.close(); focusEditorAtEnd(); return; }
  if (reviewing) setReview(false);
  pageId = id || crypto.randomUUID();
  backupKey = recoveryKey();
  recovery.hidden = !sessionStorage.getItem(backupKey);
  recovery.querySelector("span").textContent = "Page scrapped";
  restore.textContent = "Undo";
  elements.editor.replaceChildren();
  elements.intention.value = "";
  pageTitle = "";
  if (id) loadState();
  else {
    resetSessionClock();
    flow.checked = false;
    state.mode = "muse";
    updateCounts();
  }
  promptPanel.hidden = true;
  inspiration.setAttribute("aria-expanded","false");
  saveDraft();
  book.close();
  focusEditorAtEnd();
  centerLine();
}
titleField.oninput = () => {
  const page = pages[position];
  page.title = titleField.value;
  if (page.id === pageId) pageTitle = page.title;
  const record = readPage(page.id);
  try {
    localStorage.setItem(prefix+page.id,JSON.stringify({...record,title:page.title}));
    contents.options[position].textContent = (position+1)+". "+pageName(page);
  } catch { byId("page-date").textContent = "Could not save title"; }
};
byId("notebook").onclick = openBook;
byId("previous").onclick = () => showLeaf(position-1);
byId("following").onclick = () => showLeaf(position+1);
contents.onchange = () => showLeaf(contents.selectedIndex);
byId("new-page").onclick = () => openPage(null);
byId("resume").onclick = () => openPage(pages[position].id);
byId("close-book").onclick = () => book.close();
book.onkeydown = event => {
  if (event.target.matches("input,select")) return;
  if (event.key === "ArrowLeft") showLeaf(position-1);
  if (event.key === "ArrowRight") showLeaf(position+1);
};
let startTouch;
byId("leaf").ontouchstart = event => { startTouch = event.touches[0]; };
byId("leaf").ontouchend = event => {
  if (!startTouch || event.target === titleField) return;
  const dx = event.changedTouches[0].clientX-startTouch.clientX;
  const dy = event.changedTouches[0].clientY-startTouch.clientY;
  if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*2) showLeaf(position-Math.sign(dx));
};
document.addEventListener("keydown",event=>{
  if ((event.metaKey||event.ctrlKey) && event.key.toLowerCase()==="s") {
    event.preventDefault();
    saveDraft();
  }
});

// Vosk browser 0.0.8, English model vosk-model-small-en-us-0.15 (Apache 2.0).
const dictate = byId("dictate");
const voiceStatus = byId("voice-status");
let speechModel, recording;
function loadVoice() {
  if (!speechModel) speechModel = new Promise((resolve,reject)=>{
    const script = document.createElement("script");
    script.src = "vosk.js";
    script.onerror = reject;
    script.onload = () => Vosk.createModel(new URL("english.tar.gz",location.href).href,-1).then(resolve,reject);
    document.head.append(script);
  }).catch(error=>{speechModel = null; throw error;});
  return speechModel;
}
function feedback(text) {
  voiceStatus.hidden = !text;
  voiceStatus.textContent = text;
  voiceStatus.scrollTop = voiceStatus.scrollHeight;
}
function showSpeech(words, final = false, longPause = false) {
  const session = recording;
  if (!session) return;
  if (!words.trim()) {
    session.ink?.remove();
    session.ink = null;
    return;
  }
  if (!session.ink?.isConnected) {
    session.prior = getEditorText();
    session.ink = document.createElement("span");
    session.ink.className = "live-ink";
    session.ink.contentEditable = "false";
    let tail = elements.editor;
    while (tail.lastChild && ["DIV","P"].includes(tail.lastChild.nodeName)) tail = tail.lastChild;
    tail.insertBefore(session.ink,tail.lastChild?.nodeName === "BR" ? tail.lastChild : null);
  }
  const prior = session.prior;
  const space = prior && !/\s$/.test(prior) ? " " : "";
  const phrase = words.trim().replace(/\bi\b/g,"I");
  const text = !prior.trim() || /[.!?]\s*$/.test(prior) ? phrase[0].toUpperCase()+phrase.slice(1) : phrase;
  const ink = session.ink;
  if (!final) {
    if (ink.textContent === space + text) return;
    ink.textContent = space + text;
    requestAnimationFrame(() => {
      if (!ink.isConnected) return;
      const boxes = ink.getClientRects();
      const last = boxes[boxes.length - 1];
      if (last) paperView.scrollTop += last.top + last.height / 2 - innerHeight / 2;
    });
    return;
  }
  const node = document.createTextNode(paragraphText(prior,sentenceText(text)));
  ink.replaceWith(node);
  refineSpeech(session,node,longPause);
  session.ink = null;
  session.partial = "";
  focusEditorAtEnd();
  updateCounts();
  saveDraft();
  centerLine();
}
function releaseVoice(session, message="") {
  if (session !== recording) return;
  if (session.ink) showSpeech(session.partial,true);
  if (session.finishing) return;
  session.finishing = true;
  dictate.disabled = true;
  clearTimeout(session.timeout);
  session.stream?.getTracks().forEach(track=>{track.onended=null;track.stop();});
  session.source?.disconnect();
  session.capture?.disconnect();
  session.context.close().catch(()=>{});
  session.recognizer?.remove();
  feedback("Finishing punctuation…");
  session.jobs.finally(()=>{
  recording = null;
  byId("mic-label").textContent = "Dictate";
  dictate.title = "Start English dictation on this device";
  dictate.setAttribute("aria-pressed","false");
  dictate.disabled = false;
  for (const control of session.locked) control.disabled = false;
  updateCounts();
  feedback(message || (session.topicError ? "Topic detection unavailable. Check paragraph breaks." : session.fallback ? "Some phrases used the live transcript. Check the wording." : ""));
  });
}
function stopVoice() {
  const session = recording;
  if (!session || session.stopping) return;
  if (!session.capture) return releaseVoice(session);
  session.stopping = true;
  dictate.disabled = true;
  feedback("Finishing…");
  session.stream.getTracks().forEach(track=>track.stop());
  session.capture.port.postMessage("flush");
  session.timeout = setTimeout(()=>{
    if (session !== recording) return;
    showSpeech(session.partial,true);
    releaseVoice(session,"Stopped. Check the last few words.");
  },4500);
}
async function startVoice() {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode)
    return feedback("Microphone unavailable here. Try opening this page in Chrome.");
  closeCheck(false);
  if (reviewing) setReview(false);
  const session = {context:new AudioContext(),partial:"",audio:[],samples:0,jobs:Promise.resolve(),locked:[
    "notebook","second","clear-draft","restore","immersive-toggle","spell"
  ].map(byId)};
  recording = session;
  session.locked.forEach(c=>c.disabled=true);
  byId("mic-label").textContent = "Cancel";
  dictate.title = "Cancel microphone setup";
  dictate.setAttribute("aria-pressed","true");
  try {
    feedback("Allow microphone access to dictate in English. Audio stays on this device.");
    const context = session.context;
    await context.resume();
    if (session !== recording) return;
    const stream = await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
    if (session !== recording) { stream.getTracks().forEach(t=>t.stop()); return; }
    session.stream = stream;
    stream.getAudioTracks()[0].onended = stopVoice;
    feedback("Loading the local speech model…");
    session.timeout = setTimeout(()=>releaseVoice(session,"Model loading timed out. Try again."),60000);
    const [model] = await Promise.all([loadVoice(),context.audioWorklet.addModule("capture.js")]);
    if (session !== recording) return;
    clearTimeout(session.timeout);
    const recognizer = session.recognizer = new model.KaldiRecognizer(context.sampleRate);
    recognizer.setWords(true);
    recognizer.on("partialresult",({result})=>{
      if (recording !== session || session.finishing) return;
      session.partial = result.partial || "";
      showSpeech(session.partial);
    });
    recognizer.on("result",({result})=>{
      if (recording !== session || session.finishing) return;
      const words = result.result || [];
      const pause = session.lastEnd != null && words.length && words[0].start-session.lastEnd >= 2;
      if (words.length) session.lastEnd = words[words.length-1].end;
      showSpeech(result.text || session.partial,true,pause);
      session.partial = "";
      if (session.flushed) releaseVoice(session);
      else feedback("Listening…");
    });
    recognizer.on("error",()=>releaseVoice(session,"Dictation stopped. Try again."));
    session.source = context.createMediaStreamSource(stream);
    session.capture = new AudioWorkletNode(context,"voice-input");
    session.capture.port.onmessage = ({data})=>{
      if (recording !== session || session.finishing) return;
      if (data === null) {
        session.flushed = true;
        recognizer.retrieveFinalResult();
      } else {
        keepAudio(session,data);
        recognizer.acceptWaveformFloat(data,context.sampleRate);
      }
    };
    session.source.connect(session.capture).connect(context.destination);
    byId("mic-label").textContent = "Stop";
  dictate.title = "Stop dictation";
    feedback("Listening…");
  } catch (error) {
    releaseVoice(session,error.name === "NotAllowedError" ? "Microphone blocked. Allow access in your browser to dictate." :
      "Couldn’t start dictation. Check your microphone or try Chrome.");
  }
}
dictate.onclick = () => recording ? stopVoice() : startVoice();
window.addEventListener("pagehide",()=>{if(recording) releaseVoice(recording);});
document.addEventListener("visibilitychange",()=>{if(document.hidden) stopVoice();});
