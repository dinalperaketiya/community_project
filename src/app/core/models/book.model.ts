export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  year: number;
  category: string;
  cover: string;
  available: number;
  total: number;
  description: string;
  faculties?: string[];
  popularity?: number;
  sample?: boolean;
}
