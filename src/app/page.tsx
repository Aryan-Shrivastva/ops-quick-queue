"use client";

import {useEffect, useState} from "react";

type Agent = {id: string; name: string};
type Item = {
  id: string;
  title: string;
  priority: number;
  skill: string;
  effortPoints: number;
  assignedAgentId: string | null;
  unassignedReason: string | null;
};

const PRIORITY: Record<number, string> = { 1: "High", 2: "Medium", 3: "Low" };
const REASON: Record<string, string> = {
  no_matching_skill: "No agent has this skill",
  no_capacity: "No eligible agent has enough capacity",
};

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json();
  if (!res.ok) {
    const issues = data.issues?.map(
      (i: { path: string[]; message: string }) => `${i.path.join(".")}: ${i.message}`
    );
    throw new Error(issues?.join(", ") ?? "Request failed");
  }
  return data;
}

const fetchQueue = () =>
  Promise.all([api("/api/agents"), api("/api/requests")]) as Promise<[Agent[], Item[]]>;

export default function Home() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");

  function show([a, r]: [Agent[], Item[]]) {
    setAgents(a);
    setItems(r);
  }

  useEffect(() => {
    fetchQueue()
      .then(show).catch(() => setMessage("Could not load the queue"))
      .finally(() => setLoading(false));
  },[]);

  async function act(work: () => Promise<string>) {
    setBusy(true);
    setMessage("");
    try {
      const text = await work();
      show(await fetchQueue());
      setMessage(text);
    } catch (e) {
      setMessage(`Failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const run = () =>
    act(async () => {
      const result = await api("/api/assignments/run", { method: "POST" });
      const [, latest] = await fetchQueue();
      const why = latest
        .filter((r) => !r.assignedAgentId).map((r) => `${r.title}: ${REASON[r.unassignedReason ?? ""]}`);
      return [`Assigned ${result.assignedCount}.`, ...why].join("\n");
    });

  function add(e: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    act(async () => {
      await api("/api/requests", {
        method: "POST",
        body: JSON.stringify({
          title: data.get("title"),
          skill: data.get("skill"),
          priority: Number(data.get("priority")),
          effortPoints: Number(data.get("effortPoints")),
        }),
      });
      form.reset();
      return "Request added";
    });
  }

  const visible = items.filter(
    (r) =>
      (priority === "all" || r.priority === Number(priority)) &&
      (status === "all" || (status === "assigned") === Boolean(r.assignedAgentId))
  );

    return (
    <main>
      <h1>QuickOps queue</h1>

      <form onSubmit={add} className="add-form">
        <label className="title">
          Title
          <input name="title" required minLength={3} maxLength={120} />
        </label>
        <label>
          Priority
          <select name="priority">
            {[1, 2, 3].map((p) => <option key={p} value={p}>{PRIORITY[p]}</option>)}
          </select>
        </label>
        <label>
          Skill
          <select name="skill">
            {["api", "ui", "data", "security"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Effort (1-5)
          <input name="effortPoints" type="number" min={1} max={5} defaultValue={1} required />
        </label>
        <button disabled={busy}>Add request</button>
      </form>

      <div className="toolbar">
        <select aria-label="Priority filter" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="all">All priorities</option>
          {[1, 2, 3].map((p) => <option key={p} value={p}>{PRIORITY[p]}</option>)}
        </select>
        <select aria-label="Assignment filter" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All requests</option>
          <option value="assigned">Assigned</option>
          <option value="unassigned">Unassigned</option>
        </select>
        <button onClick={run} disabled={busy}>
          {busy ? "Working..." : "Run assignment"}
        </button>
      </div>
      <p role="status" className="message">{message}</p>

      {loading ? (
        <p>Loading...</p>
      ) : visible.length === 0 ? (
        <p>No requests to show.</p>
      ) : (
        <ul className="queue">
          {visible.map((r) => (
            <li key={r.id}>
              <strong>{r.title}</strong>
              <div>
                {r.id.slice(0, 8)} · {PRIORITY[r.priority]} priority · {r.skill} · effort {r.effortPoints}
              </div>
              <div>
                {r.assignedAgentId
                  ? `Assigned to ${agents.find((a) => a.id === r.assignedAgentId)?.name}`
                  : r.unassignedReason
                    ? `Unassigned: ${REASON[r.unassignedReason]}`
                    : "Not run yet"}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}