import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { connect } from "node:net";
import { setTimeout as delay } from "node:timers/promises";

const host = "127.0.0.1";
function day(ago) {
  const date = new Date();
  date.setDate(date.getDate() - ago);
  return date.toLocaleDateString("sv-SE");
}

function practiceShots() {
  return Array.from({ length: 40 }, (_, index) => {
    const id = index + 1;
    const bean = id === 5 ? 4 : index % 4;
    const age = id === 40 ? 30 : Math.floor((39 - id) / 4);
    return {
      id, date: id === 2 ? null : day(age),
      bean_name: id === 9 ? "sunrise" : ["Sunrise", "Cloudforest", "Orchard", "Nightjar", "Cedar"][bean],
      roaster: "Practice Coffee", origin: "Colombia", roast_date: day(35),
      roast_level: "Medium", process_method: "Washed",
      grind_size: id === 4 ? "2.5 turns" : id % 2 ? ".7" : ".8",
      temperature: id === 3 ? null : 93, brew_time: id === 3 ? null : 28,
      dose: 18, yield: 34 + (id % 7), grind_direction: "",
      rating: id === 39 ? null : bean === 0 ? 3 + (id % 7) : 7,
      tasting_notes: id % 3 ? "" : "Sweet, chocolatey",
    };
  });
}

let shots = practiceShots();
let nextId = 41;
let mode = "ok";
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:4999");
  console.log(req.method, url.href);
  function reply(data, status = 200) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  }
  if (req.method === "POST" && url.pathname === "/__reset") {
    shots = practiceShots();
    nextId = 41;
    mode = "ok";
    return reply({ mode });
  }
  if (req.method === "POST" && /^\/__mode\/(ok|down|empty|slow)$/.test(url.pathname)) {
    mode = url.pathname.split("/").pop();
    return reply({ mode });
  }
  if (url.pathname !== "/rest/v1/shots") return reply({}, 404);
  if (mode === "slow") await delay(1500);
  if (mode === "down") return reply({ message: "Practice outage" }, 503);
  if (req.method === "GET") return reply(mode === "empty" ? [] : [...shots].reverse());
  let body = "";
  for await (const chunk of req) body += chunk;
  try {
    if (req.method === "POST") {
      const row = JSON.parse(body);
      if (mode === "empty") {
        shots = [];
        mode = "ok";
      }
      shots.push({ ...row, id: nextId++ });
      return reply({}, 201);
    }
    const id = Number(url.searchParams.get("id")?.match(/^eq\.(\d+)$/)?.[1]);
    const shot = shots.find((row) => row.id === id);
    if (!shot || mode === "empty") return reply([]);
    if (req.method === "PATCH") Object.assign(shot, JSON.parse(body), { id });
    else if (req.method === "DELETE") shots = shots.filter((row) => row !== shot);
    else return reply({}, 405);
    return reply([{ id }]);
  } catch {
    return reply({}, 400);
  }
});

function busy(name) {
  console.error(name + " is in use.");
  process.exitCode = 1;
}

/** Try to connect: binding one address succeeds even while another app listens on all of them. */
function portTaken(port) {
  const attempts = [host, "::1"].map((address) => new Promise((resolve) => {
    const socket = connect({ port, host: address });
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  }));
  return Promise.all(attempts).then((results) => results.includes(true));
}

/** A crash leaves the lock file behind, so only a live process counts. */
function nextIsRunning() {
  try {
    process.kill(JSON.parse(readFileSync(".next/dev/lock", "utf8")).pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

function start() {
  console.log("Practice database: nothing here reaches Supabase.");
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3100", "-H", host], {
    stdio: "inherit",
    env: { ...process.env, SUPABASE_URL: "http://127.0.0.1:4999", SUPABASE_KEY: "mock" },
  });
  for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) {
    process.once(signal, () => child.kill("SIGTERM"));
  }
  child.on("exit", (code) => {
    server.close();
    process.exitCode = code ?? 0;
  });
}

server.on("error", () => busy("Port 4999"));
if (await portTaken(3100)) busy("Port 3100");
else if (await portTaken(4999)) busy("Port 4999");
else if (nextIsRunning()) busy("Next.js dev lock");
else server.listen(4999, host, start);
