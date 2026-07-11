import { z } from "zod";

export const studentSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  age: z.number().int().positive("Age must be a positive integer").max(100),
  major: z.string().min(2, "Major cannot be empty"),
});

//optional fields in update 
export const updateStudentSchema = studentSchema.partial();