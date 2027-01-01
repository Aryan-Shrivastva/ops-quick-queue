import {createRequest, listRequests} from "@/lib/queue";
import {requestSchema} from "@/lib/validation";
import {connection} from "next/server";

export async function GET(){
    await connection();
    return Response.json(listRequests());
}

export async function POST(req: Request){
    const body = await req.json().catch(()=>null);
    const parsed = requestSchema.safeParse(body);
    if(!parsed.success){
        return Response.json(
            {error: "Invalid request", issues: parsed.error.issues},
            {status:400}
        );
    }
    return Response.json(createRequest(parsed.data), {status:201});
}