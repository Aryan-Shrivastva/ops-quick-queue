# QuickOps queue

A small request queue for a coordinator. Requests can be added, filtered and assigned to three agents based on skill and capacity.

Built with Next.js, TypeScript and SQLite.

## Setup

Requires Node 22.12+ or 24.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other commands:

```bash
npm test
npm run lint
npm run build && npm start
```

The database file `quickops.db` is created on first use and loaded from `data/seed.json`. To reset, stop the server and delete `quickops.db*`.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/agents` | List agents |
| GET | `/api/requests` | List requests with assignment or reason |
| POST | `/api/requests` | Create a request |
| POST | `/api/assignments/run` | Run assignment |

Example body for creating a request:

```json
{ "title": "Fix login", "priority": 1, "skill": "api", "effortPoints": 2 }
```
`title` is 3-120 characters, `priority` is 1, 2 or 3, `skill` is `api`, `ui`, `data` or `security`, and `effortPoints` is an integer from 1 to 5.

Invalid input returns `400` with the failing fields.

## Design Notes

### Data model
- `agents`: id, name, skills (JSON text), capacityPoints
- `requests`: id, title, priority, createdAt, skill, effortPoints, assignedAgentId, unassignedReason

Remaining capacity is calculated from assigned requests instead of being stored, so the two cannot disagree.

### Algorithm
1. Subtract already assigned effort from each agent's capacity.
2. Sort unassigned requests by priority, then creation time, then ID.
3. For each request, pick an agent with the skill and enough capacity. The one with the most capacity left wins, with ties going to the lowest ID.
4. Otherwise record `no_matching_skill` or `no_capacity`.

The logic is a pure function in `src/lib/assign.ts`, so it is tested without a database. A run reads and writes inside one transaction.

### Assumptions
- Unassigned requests are checked again on every run.
- Titles are trimmed before the length check.
- Unknown fields are rejected, so a client cannot set an assignment.
- New requests get a UUID as their ID.

### Improvement with more time
Show each agent's used and remaining capacity in the UI, so the coordinator can see why a request did not fit.

## Screenshot

![Queue after running assignment](docs/queue_effort3.png)

## Status

- Incomplete items: none
- Time spent: 4.5 hours