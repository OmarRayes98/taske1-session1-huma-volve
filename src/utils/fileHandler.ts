import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";

// Zod schema for input validation (Edge Case validation)
const contentSchema = z.string().min(1, "Content cannot be empty");
const filePathSchema = z.string().min(1, "File path is invalid");

const getSafePath = (filePath: string): string => {
  filePathSchema.parse(filePath); // Validate file path validity using Zod
  return path.resolve(filePath);
};

export const createFile = async (
  filePath: string,
  content: string,
): Promise<void> => {
  try {
    contentSchema.parse(content); // Edge Case: Prevent creating an empty file
    const absolutePath = getSafePath(filePath);
    await fs.writeFile(absolutePath, content, "utf8");

    console.log(` File created successfully at: ${absolutePath}`);
  } catch (error: any) {
    console.error(` Error creating file: ${error.message}`);
    throw error;
  }
};

export const readFileContent = async (
  filePath: string,
): Promise<string | null> => {
  try {
    const absolutePath = getSafePath(filePath);

    // Edge Case: Check if file exists before reading to prevent crashes
    try {
      await fs.access(absolutePath);
    } catch {
      console.warn(` Warning: File does not exist at the specified path.`);
      return null;
    }

    const data = await fs.readFile(absolutePath, "utf8");
    return data;
  } catch (error: any) {
    console.error(` Error reading file: ${error.message}`);
    throw error;
  }
};

export const appendToFile = async (
  filePath: string,
  content: string,
): Promise<void> => {
  try {
    contentSchema.parse(content); // Edge Case: Prevent appending empty text
    const absolutePath = getSafePath(filePath);

    await fs.appendFile(absolutePath, content, "utf8");
    console.log(` New content appended successfully.`);
  } catch (error: any) {
    console.error(` Error appending to file: ${error.message}`);
    throw error;
  }
};

export const deleteFile = async (filePath: string): Promise<void> => {
  try {
    const absolutePath = getSafePath(filePath);

    // Edge Case: Check if file exists before deleting to avoid ENOENT errors
    try {
      await fs.access(absolutePath);
    } catch {
      console.log(` File does not exist or has already been deleted.`);
      return;
    }

    await fs.unlink(absolutePath);
    console.log(` File deleted successfully. System cleaned.`);
  } catch (error: any) {
    console.error(` Error deleting file: ${error.message}`);
    throw error;
  }
};