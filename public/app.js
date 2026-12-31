// The talker only accepts secure pages, so move visitors from http to https.
if (location.protocol === "http:" && !["127.0.0.1", "localhost"].includes(location.hostname)) location.replace(location.href.replace(/^http:/, "https:"));
const $ = id => document.getElementById(id);
const form = $("form"), line = $("line"), label = $("label"), statusEl = $("status"), again = $("reconnect"), auto = $("auto"), send = form.querySelector("button");
const gate = $("gate"), code = $("code"), note = $("gate-note");
const base = (window.TALKER_URL || location.origin).replace(/\/+$/, "").replace(/^http/, "ws");
const theme = background => ({ background, foreground: "#d5e8dc", cursor: background });
const term = new Terminal({ disableStdin: true, scrollback: 5000, cursorStyle: "underline", cursorInactiveStyle: "none", fontFamily: "ui-monospace,Menlo,Consolas,monospace", theme: theme("#07100b") });
const fit = new FitAddon.FitAddon();
term.loadAddon(fit);
term.open($("term"));
const resize = () => { term.options.fontSize = Math.max(10, Math.min(15, Math.floor(innerWidth / 50))); fit.fit(); };
addEventListener("resize", resize);
resize();

let ws, secret = false, telnet = 0, command = 0, history = [], at = 0;

function setSecret(on) {
  secret = on;
  line.type = on ? "password" : "text";
  label.textContent = on ? "Password" : "Say";
}

// Remove telnet commands. The talker uses "echo on/off" around password prompts.
function filter(bytes) {
  let out = "";
  for (const b of bytes) {
    if (telnet === 0) { if (b === 255) telnet = 1; else out += String.fromCharCode(b); }
    else if (telnet === 1) {
      if (b >= 251 && b <= 254) { command = b; telnet = 2; }
      else { telnet = 0; if (b === 255) out += "\xff"; }
    } else { if (b === 1 && command === 251) setSecret(true); if (b === 1 && command === 252) setSecret(false); telnet = 0; }
  }
  return out;
}

// Tints the whole window red while there is no connection.
const setOffline = on => { document.body.classList.toggle("offline", on); term.options.theme = theme(on ? "#1d0b0c" : "#07100b"); };

// Auto-reconnect: off unless the visitor turns it on. Three attempts, and then it stops.
// Only for dropped connections. Someone who signs out, or whom the talker signs out, stays out.
const WAITS = [3, 10, 30], STEADY = 30e3, NO_RETRY = [1000, 1013, 4003, 4029]; // seconds before each attempt. A connection this long clears the count
let tries = 0, waiting = 0, steady = 0;
try { auto.checked = localStorage.getItem("talker-auto-reconnect") === "on"; } catch {}
const stopWaiting = () => { clearInterval(waiting); waiting = 0; };
function retry() {
  if (!auto.checked) return;
  if (tries >= WAITS.length) { statusEl.textContent = "Disconnected. Gave up after 3 attempts."; return; }
  let left = WAITS[tries++];
  const show = () => { statusEl.textContent = `Disconnected. Attempt ${tries} of ${WAITS.length} in ${left} s`; };
  show();
  waiting = setInterval(() => { if (--left > 0) return show(); stopWaiting(); connect(true); }, 1000);
}
auto.addEventListener("change", () => {
  try { localStorage.setItem("talker-auto-reconnect", auto.checked ? "on" : "off"); } catch {}
  if (!auto.checked && waiting) { stopWaiting(); tries = 0; statusEl.textContent = "Disconnected"; }
});

const askCode = why => { setOffline(false); gate.hidden = false; form.hidden = true; again.hidden = true; statusEl.textContent = "Locked"; note.textContent = why || ""; code.value = ""; code.focus(); };
gate.addEventListener("submit", e => {
  e.preventDefault();
  sessionStorage.setItem("talker-code", [...new TextEncoder().encode(code.value.trim())].map(b => b.toString(16).padStart(2, "0")).join(""));
  connect();
});

function connect(automatic) {
  const saved = sessionStorage.getItem("talker-code");
  again.hidden = true; send.disabled = true; telnet = 0; setSecret(false);
  stopWaiting(); clearTimeout(steady);
  if (automatic) { statusEl.textContent = `Reconnecting, attempt ${tries} of ${WAITS.length}`; } // keeps what was on the screen
  else { tries = 0; statusEl.textContent = "Connecting"; term.reset(); }
  const s = ws = new WebSocket(base + "/ws", saved ? ["talker", saved] : ["talker"]);
  s.binaryType = "arraybuffer";
  s.onopen = () => { setOffline(false); if (automatic) term.write("\r\n\r\n--- Reconnected. Please sign in again. ---\r\n\r\n"); steady = setTimeout(() => { tries = 0; }, STEADY); gate.hidden = true; form.hidden = false; resize(); statusEl.textContent = "Connected"; send.disabled = false; line.focus(); };
  s.onmessage = e => term.write(typeof e.data === "string" ? e.data : filter(new Uint8Array(e.data)));
  s.onclose = e => {
    clearTimeout(steady);
    if (e.code === 4003) { sessionStorage.removeItem("talker-code"); return askCode(saved ? "That code is not right." : ""); }
    statusEl.textContent = e.code === 4029 ? "Too many attempts. Wait a minute." : e.code === 1013 ? "The talker is full" : "Disconnected"; send.disabled = true; again.hidden = false; setSecret(false); line.value = ""; setOffline(true);
    if (!NO_RETRY.includes(e.code)) retry(); };
}

form.addEventListener("submit", e => {
  e.preventDefault();
  if (ws.readyState !== WebSocket.OPEN) return;
  const text = line.value;
  ws.send(text);
  if (secret) term.write("\r\n");
  else {
    // The talker sends back what people say, so only answers to a question on the same line are shown here.
    if (term.buffer.active.cursorX > 0) term.write(text.replace(/[^ -~]/g, "?") + "\r\n");
    if (text) history.push(text);
  }
  at = history.length;
  line.value = "";
});
line.addEventListener("keydown", e => {
  if (secret || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  at = Math.max(0, Math.min(history.length, at + (e.key === "ArrowUp" ? -1 : 1)));
  line.value = history[at] || "";
});
again.addEventListener("click", () => connect());
connect();
