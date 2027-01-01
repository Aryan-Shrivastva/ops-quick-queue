import {z} from "zod";

export const requestSchema = z.strictObject({
    title: z.string().trim().min(3).max(120),
    priority: z.literal([1, 2, 3]),
    skill: z.enum(["api", "ui", "data", "security"]),
    effortPoints: z.number().int().min(1).max(10),
});

