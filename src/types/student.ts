export interface Student {
  id: number;
  name: string;
  age: number;
  major: string;
}

export interface DatabaseStructure {
  nextId: number;
  students: Student[];
}