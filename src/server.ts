// src/server.ts
import http from "http";
import path from "path";
import { Student } from "@/types/student";
import { studentSchema } from "@/validations/studentSchema";
import * as fileHandler from "@/utils/fileHandler";

const PORT = 3000;
const DB_FILE_PATH = path.join(__dirname, "students.json");

const loadStudents = async (): Promise<Student[]> => {
  const content = await fileHandler.readFileContent(DB_FILE_PATH);
  if (!content) return [];
  try {
    return JSON.parse(content) as Student[];
  } catch {
    return [];
  }
};

//save students in file
const saveStudents = async (students: Student[]): Promise<void> => {
  await fileHandler.createFile(DB_FILE_PATH, JSON.stringify(students, null, 2));
};

//function to get request body as string
const getRequestBody = (req: http.IncomingMessage): Promise<string> => {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk.toString()));
    req.on("end", () => resolve(body));
    req.on("error", (err) => reject(err));
  });
};

// create HTTP server
const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  //header for json data
  res.setHeader("Content-Type", "application/json");

  console.log(`[${new Date().toISOString()}] ${method} ${url}`);

  try {
    // 1. GET /students
    if (method === "GET" && url === "/students") {
      const students = await loadStudents();
      res.writeHead(200);
      return res.end(JSON.stringify({ success: true, data: students }));
    }

    // 2. POST /students
    if (method === "POST" && url === "/students") {
      const bodyText = await getRequestBody(req);

      //convert  body's string to body as object
      const parsedBody = JSON.parse(bodyText || "{}");

      // validation with zod schema
      const validationResult = studentSchema.safeParse(parsedBody);

      if (!validationResult.success) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            success: false,
            message: "Validation Error",
            errors: validationResult.error.format(),
          }),
        );
      }

      const students = await loadStudents();

      // add student with auto-incremented id
      const newStudent: Student = {
        id: students.length > 0 ? students[students.length - 1].id + 1 : 1,
        ...validationResult.data,
      };

      students.push(newStudent);
      await saveStudents(students); // save student in a file

      res.writeHead(201);
      return res.end(JSON.stringify({ success: true, data: newStudent }));
    }

    // -----------------------------------------------------------
    // Routes with Dynamic IDs: /students/:id
    // for update and delete operations all inside match condition
    // -----------------------------------------------------------
    const match = url?.match(/^\/students\/(\d+)$/);

    if (match) {
      const studentId = parseInt(match[1], 10);
      const students = await loadStudents();
      const studentIndex = students.findIndex((s) => s.id === studentId);

      // 3. GET /students/:id -> Read specific student
      if (method === "GET") {
        if (studentIndex === -1) {
          res.writeHead(404);
          return res.end(
            JSON.stringify({
              success: false,
              message: `Student with ID ${studentId} not found`,
            }),
          );
        }
        res.writeHead(200);
        return res.end(
          JSON.stringify({ success: true, data: students[studentIndex] }),
        );
      }

      // 4. PUT /students/:id -> Update specific student fully
      if (method === "PUT") {
        if (studentIndex === -1) {
          res.writeHead(404);
          return res.end(
            JSON.stringify({
              success: false,
              message: `Student with ID ${studentId} not found`,
            }),
          );
        }

        const bodyText = await getRequestBody(req);
        const parsedBody = JSON.parse(bodyText || "{}");

        // Validate incoming updates using Zod
        const validationResult = studentSchema.safeParse(parsedBody);
        if (!validationResult.success) {
          res.writeHead(400);
          return res.end(
            JSON.stringify({
              success: false,
              errors: validationResult.error.format(),
            }),
          );
        }

        // Apply update maintaining the same ID
        students[studentIndex] = { id: studentId, ...validationResult.data };
        await saveStudents(students);

        res.writeHead(200);
        return res.end(
          JSON.stringify({ success: true, data: students[studentIndex] }),
        );
      }

      // 5. DELETE /students/:id -> Delete specific student
      if (method === "DELETE") {
        if (studentIndex === -1) {
          res.writeHead(404);
          return res.end(
            JSON.stringify({
              success: false,
              message: `Student with ID ${studentId} not found`,
            }),
          );
        }

        // Remove student from array
        const deletedStudent = students.splice(studentIndex, 1);
        await saveStudents(students);

        res.writeHead(200);
        return res.end(
          JSON.stringify({
            success: true,
            message: "Student deleted successfully",
            data: deletedStudent[0],
          }),
        );
      }
    }

    // If the route is not found, return a 404 response
    res.writeHead(404);
    return res.end(
      JSON.stringify({ success: false, message: "Route not found" }),
    );
  } catch (error: any) {
    console.error(` Server Internal Error: ${error.message}`);
    res.writeHead(500);
    return res.end(
      JSON.stringify({ success: false, message: "Internal Server Error" }),
    );
  }
});

server.listen(PORT, () => {
  console.log(
    ` HTTP Server is running and listening on http://localhost:${PORT}`,
  );
  console.log(` Database backup linked at: ${DB_FILE_PATH}`);
});
