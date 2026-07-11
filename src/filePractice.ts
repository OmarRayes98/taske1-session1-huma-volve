// src/filePractice.ts
import * as fileHandler from "@/utils/fileHandler";
import path from "path";
import readline from "readline";
import { promises as fs } from "fs";

// Utility function to get interactive user input via Terminal
const askUser = (query: string): Promise<string> => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) =>
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    })
  );
};

const runFilePractice = async (): Promise<void> => {
  console.log(" Start running files part_2...\n");

  const targetFile = path.join(__dirname, "practice.txt");

  try {
    //  Edge Case Check: Check if file already exists to prevent accidental overwrite
    let shouldWrite = true;
    try {
      await fs.access(targetFile);
      // If fs.access doesn't throw an error, the file exists!
      const overwriteAnswer = await askUser(
        "⚠️ Warning: 'practice.txt' already exists. Do you want to OVERWRITE it? (yes/no): "
      );
      
      if (overwriteAnswer !== "yes" && overwriteAnswer !== "y") {
        shouldWrite = false;
        console.log(" Action Canceled: File creation skipped to protect existing data.");
      }
    } catch {
      // File does not exist, safe to proceed without asking
    }

    if (shouldWrite) {
      // Step 1: Create/Overwrite the file
      console.log(" Request: Creating file (Part 2 of task)...");
      await fileHandler.createFile(
        targetFile,
        "First Content: Welcome to Node.js File System.\n"
      );

      // Step 2: Read the file content
      console.log("\n Request: Reading file (Part 2 of task)...");
      const initialContent = await fileHandler.readFileContent(targetFile);
      console.log(`--- Content ---\n${initialContent}---------------\n`);

      // Step 3: Append new content
      console.log(" Request: Appending new text to the file...");
      await fileHandler.appendToFile(
        targetFile,
        "Second Content: This line has been appended successfully.\n"
      );

      // Read again to confirm append operation
      console.log("\n Request: Reading after appending (Part 2 of task)...");
      const updatedContent = await fileHandler.readFileContent(targetFile);
      console.log(
        `--- Updated Content ---\n${updatedContent}----------------------\n`
      );

      // Step 4: Conditional Delete based on user input
      const deleteAnswer = await askUser("❓ Do you want to delete the practice file now? (yes/no): ");

      if (deleteAnswer === "yes" || deleteAnswer === "y") {
        console.log("\n Request: Deleting file (Part 2 of task)...");
        await fileHandler.deleteFile(targetFile);
      } else {
        console.log("\nAction Skipped: The file has been kept safely on your disk.");
      }
    }

  } catch (globalError: any) {
    console.error(
      ` An unexpected error occurred in the global scenario: ${globalError.message}`
    );
  } finally {
    console.log(
      "\n All execution steps for Part 2 have been processed."
    );
  }
};

runFilePractice();