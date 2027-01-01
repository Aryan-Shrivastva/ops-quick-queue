import {randomUUID } from "node:crypto";
import {z} from "zod";
import {assign, type Agent, type Request} from "./assign";
import {createDb} from "./db";
import {requestSchema} from "./validation";

let db: ReturnType<typeof createDb> | undefined;
const getDb = () => (db ??= createDb());

type AgentRow = { id: string; name: string; skills: string; capacityPoints: number };

export function listAgents(): (Agent & {name: string})[] {
    const rows = getDb().prepare("SELECT * FROM agents ORDER BY id").all() as AgentRow[];
    return rows.map((a) => ({ ...a, skills: JSON.parse(a.skills)}));
}

export function listRequests(){
    return getDb().prepare("SELECT * FROM requests ORDER BY priority, createdAt, id")
    .all() as (Request & {title: string; unassignedReason: string | null})[];
}

export function createRequest(input: z.infer<typeof requestSchema>){
    const request = {
        ...input,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        assignedAgentId: null,
        unassignedReason: null,
    };
    getDb().prepare("INSERT INTO requests VALUES (@id, @title, @priority, @createdAt, @skill, @effortPoints, @assignedAgentId, @unassignedReason)").run(request);

    return request;
}

export function runAssignment(){
    return getDb().transaction(()=>{
        const decisions = assign(listAgents(), listRequests());
        const update = getDb().prepare("UPDATE requests SET assignedAgentId=@assignedAgentId, unassignedReason=@unassignedReason WHERE id=@requestId");
        
        decisions.forEach((d) => update.run(d));

        return {
            assignedCount: decisions.filter((d) => d.assignedAgentId).length,
            unassigned: decisions.filter((d) => !d.assignedAgentId).map((d)=> d.requestId),
        };
    })();
}