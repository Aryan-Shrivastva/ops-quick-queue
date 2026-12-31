export type Agent = {id: string, skills: string[], capacityPoints: number};

export type Request = {
    id: string,
    priority: number,
    createdAt: string, 
    skill: string,
    effortPoints: number,
    assignedAgentId: string | null,
    
};

export type Decision = {
    requestId: string,
    assignedAgentId: string | null,
    unassignedReason: "no_matching_skill" | "no_capacity" | null;
};

export function assign(agents: Agent[], requests: Request[]): Decision[]{

    const remaining = new Map(agents.map((a)=> [a.id, a.capacityPoints]));
    for (const r of requests){
        if(r.assignedAgentId) {
            remaining.set(r.assignedAgentId, remaining.get(r.assignedAgentId)! - r.effortPoints);
        }
    }

    const queue = requests.filter((r) => !r.assignedAgentId).sort((a, b) => a.priority - b.priority || Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id));

    return queue.map((r): Decision => {
        const skilled = agents.filter((a) => a.skills.includes(r.skill)); //gives matching candidates
        if (skilled.length === 0) {
            return {requestId: r.id, assignedAgentId: null, unassignedReason: "no_matching_skill"};
        }

        const [best] = skilled.filter((a)=> remaining.get(a.id)! >= r.effortPoints).sort((a, b) => remaining.get(b.id)! - remaining.get(a.id)! || a.id.localeCompare(b.id));

        if (!best){
            return {requestId: r.id, assignedAgentId: null, unassignedReason: "no_capacity"};
        }
        remaining.set(best.id, remaining.get(best.id)! - r.effortPoints); //remaining.get(best.id)! -> means expect it to be present here 
        return {requestId: r.id, assignedAgentId: best.id, unassignedReason: null};
    });

}