import{ runAssignment } from "@/lib/queue";

export function POST(){
    return Response.json(runAssignment());
}