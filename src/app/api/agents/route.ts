import { connection } from "next/server";
import { listAgents } from "@/lib/queue";

export async function GET() {
  await connection();
  return Response.json(listAgents());
}