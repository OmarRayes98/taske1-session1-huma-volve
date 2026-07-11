// src/server.ts
import http from "http";
import path from "path";
import { Student, DatabaseStructure } from "@/types/student";
import { studentSchema } from "@/validations/studentSchema";
import * as fileHandler from "@/utils/fileHandler";

const PORT = 3000;
const DB_FILE_PATH = path.join(__dirname, "students.json");


const loadStudents = async (): Promise<DatabaseStructure> => {
  const content = await fileHandler.readFileContent(DB_FILE_PATH);
  if (!content) return { nextId: 1, students: [] };
  try {
    return JSON.parse(content) as DatabaseStructure;
  } catch {
    return { nextId: 1, students: [] };
  }
};

//save students in file
const saveDataDirectly = async (data: DatabaseStructure): Promise<void> => {
  await fileHandler.createFile(DB_FILE_PATH, JSON.stringify(data, null, 2));
};

// Function to get request body as string
const getRequestBody = (req: http.IncomingMessage): Promise<string> => {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk.toString()));
    req.on("end", () => resolve(body));
    req.on("error", (err) => reject(err));
  });
};

// Create HTTP Server
const server = http.createServer(async (req, res) => {
  const { method, url } = req;
  res.setHeader("Content-Type", "application/json");

  console.log(`[${new Date().toISOString()}] ${method} ${url}`);

  try {
    // 1. GET /students
    if (method === "GET" && url === "/students") {
      const db = await loadStudents();
      res.writeHead(200);
      return res.end(JSON.stringify({ success: true, data: db.students }));
    }

    // 2. POST /students
    if (method === "POST" && url === "/students") {
      const bodyText = await getRequestBody(req);
      const parsedBody = JSON.parse(bodyText || "{}");

      const validationResult = studentSchema.safeParse(parsedBody);
      if (!validationResult.success) {
        res.writeHead(400);
        return res.end(JSON.stringify({ success: false, errors: validationResult.error.format() }));
      }

      const db = await loadStudents();
      const currentId = db.nextId;

      const newStudent: Student = {
        id: currentId,
        ...validationResult.data,
      };

      db.students.push(newStudent);
      db.nextId += 1; //  auto-increment nextId for the next student
      
      await saveDataDirectly(db);

      res.writeHead(201);
      return res.end(JSON.stringify({ success: true, data: newStudent }));
    }

    // Routes with Dynamic IDs: /students/:id
    const match = url?.match(/^\/students\/(\d+)$/);

    if (match) {
      const studentId = parseInt(match[1], 10);
      const db = await loadStudents();
      const studentIndex = db.students.findIndex((s) => s.id === studentId);

      // 3. GET /students/:id -> Read specific student
      if (method === "GET") {
        if (studentIndex === -1) {
          res.writeHead(404);
          return res.end(JSON.stringify({ success: false, message: `Student with ID ${studentId} not found` }));
        }
        res.writeHead(200);
        return res.end(JSON.stringify({ success: true, data: db.students[studentIndex] }));
      }

      // 4. PUT /students/:id -> Update specific student fully
      if (method === "PUT") {
        if (studentIndex === -1) {
          res.writeHead(404);
          return res.end(JSON.stringify({ success: false, message: `Student with ID ${studentId} not found` }));
        }

        const bodyText = await getRequestBody(req);
        const parsedBody = JSON.parse(bodyText || "{}");

        const validationResult = studentSchema.safeParse(parsedBody);
        if (!validationResult.success) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, errors: validationResult.error.format() }));
        }

        db.students[studentIndex] = { id: studentId, ...validationResult.data };
        await saveDataDirectly(db);

        res.writeHead(200);
        return res.end(JSON.stringify({ success: true, data: db.students[studentIndex] }));
      }

      // 5. DELETE /students/:id -> Delete specific student
      if (method === "DELETE") {
        if (studentIndex === -1) {
          res.writeHead(404);
          return res.end(JSON.stringify({ success: false, message: `Student with ID ${studentId} not found` }));
        }

        const deletedStudent = db.students.splice(studentIndex, 1);
        await saveDataDirectly(db);

        res.writeHead(200);
        return res.end(JSON.stringify({ success: true, message: "Student deleted successfully", data: deletedStudent[0] }));
      }
    }

    res.writeHead(404);
    return res.end(JSON.stringify({ success: false, message: "Route not found" }));

  } catch (error: any) {
    console.error(` Server Internal Error: ${error.message}`);
    res.writeHead(500);
    return res.end(JSON.stringify({ success: false, message: "Internal Server Error" }));
  }
});

server.listen(PORT, () => {
  console.log(` HTTP Server is running directly on file at http://localhost:${PORT}`);
  console.log(` File edits allowed anytime: ${DB_FILE_PATH}`);
});