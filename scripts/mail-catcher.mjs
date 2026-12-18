#!/usr/bin/env node
/**
 * A tiny local mail catcher for development (no downloads, no dependencies).
 *
 *   SMTP  127.0.0.1:1025  accepts every message and sends nothing onward
 *   Inbox http://localhost:8025  lists what arrived (refreshes itself)
 *   JSON  GET /api/messages, GET /api/messages/:id, DELETE /api/messages
 *
 * Messages live in memory only and vanish when it stops. SMTP always listens
 * on 127.0.0.1 only. The inbox does too, unless it is started with --lan
 * (or MAIL_WEB_HOST=0.0.0.0) to read it from another device on your home network (npm run mail:lan).
 *
 *   npm run mail          (MAIL_SMTP_PORT / MAIL_WEB_PORT to change ports)
 */
import net from "node:net";
import http from "node:http";

const HOST = "127.0.0.1";
const SMTP_PORT = Number(process.env.MAIL_SMTP_PORT || 1025);
const WEB_PORT = Number(process.env.MAIL_WEB_PORT || 8025);
const WEB_HOST = process.env.MAIL_WEB_HOST || (process.argv.includes("--lan") ? "0.0.0.0" : HOST);
const MAX_BYTES = 2_000_000;
const MAX_MESSAGES = 200;

/** @type {Array<{id:string, from:string, to:string[], subject:string, date:string, text:string, html:string, raw:string}>} */
const messages = [];
let nextId = 1;

/* --------------------------------- Parsing -------------------------------- */

function decodeWords(value) {
  // RFC 2047 encoded words, e.g. =?UTF-8?B?...?=
  return value.replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (_, _cs, enc, data) => {
    try {
      if (enc.toUpperCase() === "B") return Buffer.from(data, "base64").toString("utf8");
      return decodeQP(data.replace(/_/g, " "));
    } catch {
      return data;
    }
  });
}

function decodeQP(text) {
  const bytes = [];
  const src = text.replace(/=\r?\n/g, "");
  for (let i = 0; i < src.length; i++) {
    if (src[i] === "=" && /^[0-9A-F]{2}$/i.test(src.slice(i + 1, i + 3))) {
      bytes.push(parseInt(src.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(...Buffer.from(src[i], "utf8"));
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

function splitHead(raw) {
  const at = raw.search(/\r?\n\r?\n/);
  const head = at === -1 ? raw : raw.slice(0, at);
  const body = at === -1 ? "" : raw.slice(at).replace(/^\r?\n\r?\n/, "");
  const headers = {};
  for (const line of head.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  }
  return { headers, body };
}

function decodeBody(body, encoding = "") {
  const enc = encoding.toLowerCase();
  if (enc === "base64") return Buffer.from(body.replace(/\s+/g, ""), "base64").toString("utf8");
  if (enc === "quoted-printable") return decodeQP(body);
  return body;
}

/** Walks a (possibly multipart) message and keeps the first text and HTML parts. */
function parseParts(headers, body, out) {
  const type = headers["content-type"] || "text/plain";
  const boundary = /boundary="?([^";]+)"?/i.exec(type)?.[1];
  if (/^multipart\//i.test(type) && boundary) {
    for (const chunk of body.split(`--${boundary}`).slice(1)) {
      if (chunk.startsWith("--")) break;
      const part = splitHead(chunk.replace(/^\r?\n/, ""));
      parseParts(part.headers, part.body, out);
    }
    return;
  }
  const decoded = decodeBody(body, headers["content-transfer-encoding"]);
  if (/^text\/html/i.test(type)) out.html ||= decoded;
  else if (/^text\/plain/i.test(type)) out.text ||= decoded;
}

function store(envelope, raw) {
  const { headers, body } = splitHead(raw);
  const parts = { text: "", html: "" };
  parseParts(headers, body, parts);
  messages.unshift({
    id: String(nextId++),
    from: decodeWords(headers.from || envelope.from),
    to: envelope.to,
    subject: decodeWords(headers.subject || "(no subject)"),
    date: new Date().toISOString(),
    text: parts.text,
    html: parts.html,
    raw,
  });
  messages.length = Math.min(messages.length, MAX_MESSAGES);
  console.log(`[mail] ${new Date().toLocaleTimeString()} "${messages[0].subject}" → ${envelope.to.join(", ")}`);
}

/* ---------------------------------- SMTP ---------------------------------- */

const smtp = net.createServer((socket) => {
  socket.setEncoding("utf8");
  socket.setTimeout(60_000, () => socket.end("421 Timeout\r\n"));
  const reply = (line) => socket.write(`${line}\r\n`);
  let envelope = { from: "", to: [] };
  let inData = false;
  let data = "";
  let buffer = "";

  reply("220 study-compass-mail ESMTP ready");
  socket.on("data", (chunk) => {
    buffer += chunk;
    while (true) {
      if (inData) {
        const end = buffer.indexOf("\r\n.\r\n");
        const endAtStart = data === "" && buffer.startsWith(".\r\n");
        if (end === -1 && !endAtStart) {
          if (data.length + buffer.length > MAX_BYTES) { reply("552 Message too big"); socket.end(); return; }
          // Keep the last 4 chars in case the terminator is split across chunks.
          data += buffer.slice(0, Math.max(0, buffer.length - 4));
          buffer = buffer.slice(Math.max(0, buffer.length - 4));
          return;
        }
        const cut = endAtStart ? 0 : end;
        data += buffer.slice(0, cut);
        buffer = buffer.slice(cut + (endAtStart ? 3 : 5));
        inData = false;
        const raw = data.replace(/\r\n\.\./g, "\r\n.").replace(/^\.\./, ".");
        data = "";
        try { store(envelope, raw); } catch (error) { console.error("[mail] could not read a message:", error); }
        envelope = { from: "", to: [] };
        reply("250 OK: queued");
        continue;
      }
      const nl = buffer.indexOf("\r\n");
      if (nl === -1) return;
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 2);
      const verb = line.slice(0, 4).toUpperCase();
      if (verb === "EHLO") { socket.write("250-study-compass-mail\r\n250-8BITMIME\r\n250 SIZE 2000000\r\n"); }
      else if (verb === "HELO") reply("250 study-compass-mail");
      else if (verb === "MAIL") { envelope = { from: /<([^>]*)>/.exec(line)?.[1] ?? "", to: [] }; reply("250 OK"); }
      else if (verb === "RCPT") { envelope.to.push(/<([^>]*)>/.exec(line)?.[1] ?? ""); reply("250 OK"); }
      else if (verb === "DATA") {
        if (!envelope.to.length) { reply("503 Need RCPT first"); continue; }
        inData = true; reply("354 End data with <CR><LF>.<CR><LF>");
      }
      else if (verb === "RSET") { envelope = { from: "", to: [] }; reply("250 OK"); }
      else if (verb === "NOOP") reply("250 OK");
      else if (verb === "QUIT") { reply("221 Bye"); socket.end(); return; }
      else reply("502 Command not implemented");
    }
  });
  socket.on("error", () => {});
});

/* ----------------------------------- Web ---------------------------------- */

const summary = (m) => ({ id: m.id, from: m.from, to: m.to, subject: m.subject, date: m.date });

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Local inbox · Study Compass</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{font-family:system-ui,Segoe UI,sans-serif;color:#1d1b33;background:#f3f2fb}
body{margin:0;display:grid;grid-template-columns:minmax(16rem,22rem) 1fr;height:100vh}
header{grid-column:1/-1;display:flex;align-items:center;gap:.8rem;padding:.7rem 1rem;background:#4b3fbf;color:#fff}
header h1{font-size:1rem;margin:0;flex:1} header small{opacity:.8}
button{font:inherit;border:0;border-radius:.5rem;padding:.4rem .8rem;cursor:pointer;background:#fff;color:#4b3fbf;font-weight:600}
#list{overflow:auto;border-right:1px solid #ddd;background:#fff;margin:0;padding:0;list-style:none}
#list li{padding:.7rem 1rem;border-bottom:1px solid #eee;cursor:pointer}
#list li:hover{background:#f6f5ff} #list li.on{background:#e9e6ff}
#list b{display:block;font-size:.9rem} #list span{font-size:.75rem;color:#666}
main{overflow:auto;padding:1rem} .meta{font-size:.85rem;color:#444;margin-bottom:.8rem;line-height:1.6}
iframe{width:100%;height:70vh;border:1px solid #ddd;border-radius:.6rem;background:#fff}
pre{white-space:pre-wrap;background:#fff;border:1px solid #ddd;border-radius:.6rem;padding:1rem}
.empty{color:#777;padding:2rem 1rem;text-align:center}
</style></head><body>
<header><h1>Local inbox</h1><small>Nothing here leaves this PC · SMTP 127.0.0.1:${SMTP_PORT}</small><button id="clear">Delete all</button></header>
<ul id="list"></ul><main id="view"><p class="empty">Emails sent by the app appear here.</p></main>
<script>
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
let current=null,seen="";
async function load(){
  const list=await (await fetch("/api/messages")).json();
  const sig=list.map(m=>m.id).join(",");
  if(sig===seen)return; seen=sig;
  document.getElementById("list").innerHTML=list.length?list.map(m=>
    '<li data-id="'+m.id+'" class="'+(m.id===current?"on":"")+'"><b>'+esc(m.subject)+'</b><span>To '+esc(m.to.join(", "))+' · '+new Date(m.date).toLocaleTimeString()+'</span></li>').join("")
    :'<li class="empty">No emails yet</li>';
  if(list.length&&!current)show(list[0].id);
}
async function show(id){
  current=id; seen="";
  const m=await (await fetch("/api/messages/"+id)).json();
  const v=document.getElementById("view");
  v.innerHTML='<div class="meta"><b>'+esc(m.subject)+'</b><br>From: '+esc(m.from)+'<br>To: '+esc(m.to.join(", "))+'<br>'+new Date(m.date).toLocaleString()+'</div>';
  if(m.html){const f=document.createElement("iframe");f.setAttribute("sandbox","allow-popups allow-popups-to-escape-sandbox");f.srcdoc=m.html;v.appendChild(f);}
  else{const p=document.createElement("pre");p.textContent=m.text;v.appendChild(p);}
  load();
}
document.getElementById("list").onclick=e=>{const li=e.target.closest("li[data-id]");if(li)show(li.dataset.id);};
document.getElementById("clear").onclick=async()=>{await fetch("/api/messages",{method:"DELETE"});current=null;seen="";document.getElementById("view").innerHTML='<p class="empty">Inbox cleared.</p>';load();};
load();setInterval(load,2000);
</script></body></html>`;

const web = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${HOST}`);
  const json = (code, body) => {
    res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === "/" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(PAGE);
  }
  if (url.pathname === "/api/messages" && req.method === "GET") return json(200, messages.map(summary));
  if (url.pathname === "/api/messages" && req.method === "DELETE") { messages.length = 0; return json(200, { ok: true }); }
  const one = /^\/api\/messages\/(\d+)$/.exec(url.pathname);
  if (one && req.method === "GET") {
    const m = messages.find((x) => x.id === one[1]);
    return m ? json(200, m) : json(404, { error: "not found" });
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});

smtp.on("error", (e) => { console.error(`[mail] SMTP port ${SMTP_PORT}: ${e.message}`); process.exit(1); });
web.on("error", (e) => { console.error(`[mail] web port ${WEB_PORT}: ${e.message}`); process.exit(1); });
smtp.listen(SMTP_PORT, HOST, () => console.log(`[mail] SMTP listening on ${HOST}:${SMTP_PORT}`));
web.listen(WEB_PORT, WEB_HOST, () => console.log(`[mail] Inbox at http://localhost:${WEB_PORT}${WEB_HOST === HOST ? "" : " (and from other devices on this network)"}`));
