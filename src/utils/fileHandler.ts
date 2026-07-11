import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";

// زوود سكيما للتحقق من المدخلات النصية (Edge Case validation)
const contentSchema = z.string().min(1, "المحتوى النصي لا يمكن أن يكون فارغاً");
const filePathSchema = z.string().min(1, "مسار الملف غير صالح");

const getSafePath = (filePath: string): string => {
  filePathSchema.parse(filePath); // التحقق من صلاحية المسار عبر Zod
  return path.resolve(filePath);
};

export const createFile = async (
  filePath: string,
  content: string,
): Promise<void> => {
  try {
    contentSchema.parse(content); // Edge Case: منع كتابة ملف فارغ
    const absolutePath = getSafePath(filePath);
    await fs.writeFile(absolutePath, content, "utf8");

    console.log(`تم إنشاء الملف بنجاح في: ${absolutePath}`);
  } catch (error: any) {
    console.error(` خطأ أثناء إنشاء الملف: ${error.message}`);
    throw error;
  }
};

export const readFileContent = async (
  filePath: string,
): Promise<string | null> => {
  try {
    const absolutePath = getSafePath(filePath);

    // Edge Case: التحقق من وجود الملف قبل القراءة لمنع التوقف المفاجئ (Crash)
    try {
      await fs.access(absolutePath);
    } catch {
      console.warn(` تنبيه: الملف غير موجود في المسار المحدد.`);
      return null;
    }

    const data = await fs.readFile(absolutePath, "utf8");
    return data;
  } catch (error: any) {
    console.error(` خطأ أثناء قراءة الملف: ${error.message}`);
    throw error;
  }
};

export const appendToFile = async (
  filePath: string,
  content: string,
): Promise<void> => {
  try {
    contentSchema.parse(content); // Edge Case: منع إضافة نص فارغ
    const absolutePath = getSafePath(filePath);

    await fs.appendFile(absolutePath, content, "utf8");
    console.log(` تم إضافة المحتوى الجديد بنجاح.`);
  } catch (error: any) {
    console.error(` خطأ أثناء الإضافة للملف: ${error.message}`);
    throw error;
  }
};

export const deleteFile = async (filePath: string): Promise<void> => {
  try {
    const absolutePath = getSafePath(filePath);

    // Edge Case: التحقق من وجود الملف قبل الحذف لتفادي خطأ (ENOENT)
    try {
      await fs.access(absolutePath);
    } catch {
      console.log(` الملف غير موجود بالفعل أو تم حذفه مسبقاً.`);
      return;
    }

    await fs.unlink(absolutePath);
    console.log(`تم حذف الملف بنجاح وتنظيف النظام.`);
  } catch (error: any) {
    console.error(` خطأ أثناء حذف الملف: ${error.message}`);
    throw error;
  }
};
