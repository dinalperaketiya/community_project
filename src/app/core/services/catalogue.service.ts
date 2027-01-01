import { Injectable } from '@angular/core';
import { Book } from '../models/book.model';
import { SUSL_FACULTIES } from '../models/faculty.model';

const covers = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=480&q=80',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=480&q=80',
  'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=480&q=80',
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=480&q=80',
  'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=480&q=80',
  'https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=480&q=80'
];

@Injectable({ providedIn: 'root' })
export class CatalogueService {
  readonly books: Book[] = [
    {
      id: 'data-intensive', title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann',
      isbn: '9781449373320', year: 2017, category: 'Computer Science and IT', cover: covers[0],
      available: 2, total: 4, popularity: 96, faculties: ['Faculty of Computing', 'Faculty of Technology'],
      description: 'A practical guide to the principles and trade-offs behind reliable data systems.', sample: true
    },
    {
      id: 'lean-startup', title: 'The Lean Startup', author: 'Eric Ries',
      isbn: '9780307887894', year: 2011, category: 'Management Studies', cover: covers[1],
      available: 0, total: 3, popularity: 91, faculties: ['Faculty of Management Studies', 'Faculty of Graduate Studies'],
      description: 'A modern approach to building products through validated learning.', sample: true
    },
    {
      id: 'thinking', title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman',
      isbn: '9780374533557', year: 2011, category: 'Social Sciences', cover: covers[2],
      available: 1, total: 2, popularity: 86, faculties: ['Faculty of Social Sciences & Languages', 'Faculty of Graduate Studies'],
      description: 'An exploration of the two systems that drive the way we think.', sample: true
    },
    {
      id: 'brief-time', title: 'A Brief History of Time', author: 'Stephen Hawking',
      isbn: '9780553380163', year: 1998, category: 'Natural Sciences', cover: covers[3],
      available: 3, total: 3, popularity: 79, faculties: ['Faculty of Applied Sciences', 'Faculty of Technology'],
      description: 'A landmark introduction to the universe, from the big bang to black holes.', sample: true
    },
    {
      id: 'clean-architecture', title: 'Clean Architecture', author: 'Robert C. Martin',
      isbn: '9780134494166', year: 2017, category: 'Engineering and Technology', cover: covers[4],
      available: 2, total: 2, popularity: 74, faculties: ['Faculty of Computing', 'Faculty of Technology'],
      description: 'A practical guide to software architecture and maintainable systems.', sample: true
    },
    {
      id: 'research-methodology', title: 'Research Methodology', author: 'Ranjit Kumar',
      isbn: '9781446269978', year: 2019, category: 'Research Publications', cover: covers[5],
      available: 1, total: 2, popularity: 68, faculties: [...SUSL_FACULTIES],
      description: 'An introduction to designing, conducting, and presenting research.', sample: true
    }
  ];

  getById(id: string): Book | undefined {
    return this.books.find(book => book.id === id);
  }
}
