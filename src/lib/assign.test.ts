import {expect, test} from "vitest";
import seed from "../../data/seed.json";
import { assign, type Request } from "./assign";

const fresh = (): Request[] => seed.requests.map((r) => ({ ...r, assignedAgentId: null }));

const req = (id: string, skill: string, effortPoints: number): Request => ({
    id, skill, effortPoints, priority:1, 
    createdAt: "2026-11-10T09:00:00Z", assignedAgentId: null,
});

test("assigns the seed data correctly", () => {
    const result = Object.fromEntries(assign(seed.agents, fresh()).map((d) => [d.requestId, d.assignedAgentId ?? d.unassignedReason])
    );

    expect(result).toEqual({
        R101: "A2", R102: "A1", R103: "A3", R104: "A2", R105: "no_matching_skill", R106: "no_capacity", R107: "A1", R108: "no_capacity", R109: "A2",
    });
});

test("reports a missing skill and a lack of capacity", () => {
    const agents = [{id: "A1", skills: ["api"], capacityPoints: 2}];
    const [a, b] = assign(agents, [req("R1", "security", 1), req("R2", "api", 3)]);

    expect(a.unassignedReason).toBe("no_matching_skill");
    expect(b.unassignedReason).toBe("no_capacity");
});

test("breaks a capacity tie by lowest agent id", ()=>{
    const agents = ["A2", "A1"].map((id)=> ({id, skills: ["api"], capacityPoints: 3}));
    expect(assign(agents, [req("R1", "api", 1)])[0].assignedAgentId).toBe("A1");
});

test("a second run changes nothing", ()=>{
    const requests = fresh();
    const first = assign(seed.agents, requests);
    for (const d of first){
        requests.find((r)=> r.id === d.requestId)!.assignedAgentId = d.assignedAgentId;
    }

    const second = assign(seed.agents, requests);

    expect(second).toEqual(first.filter((d) => !d.assignedAgentId));

});