import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CatalogueService } from '../../core/services/catalogue.service';
import { Book } from '../../core/models/book.model';
import { SUSL_FACULTIES } from '../../core/models/faculty.model';

type CatalogueView = 'catalogue' | 'advanced' | 'authority' | 'popular';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss'
})
export class CatalogueComponent {
  query = '';
  field = 'kw';
  faculty = '';
  category = '';
  availability = '';
  sort = 'title';
  viewMode: CatalogueView = 'catalogue';
  advancedTitle = '';
  advancedAuthor = '';
  advancedSubject = '';
  advancedIsbn = '';
  authorityTerm = '';
  authorityType = 'author';
  authorityOption = 'contains';
  results: Book[] = [];
  categories: string[] = [];
  readonly faculties = SUSL_FACULTIES;

  constructor(private readonly data: CatalogueService, route: ActivatedRoute, private readonly router: Router) {
    this.results = data.books;
    this.categories = [...new Set(data.books.map(book => book.category))];
    route.queryParams.subscribe(params => {
      this.query = params['q'] || '';
      this.field = params['field'] || 'kw';
      this.faculty = params['faculty'] || '';
      this.category = params['category'] || '';
      this.sort = params['sort'] === 'year' ? 'year' : params['sort'] === 'popular' ? 'popular' : 'title';
      this.viewMode = params['advanced']
        ? 'advanced'
        : params['mode'] === 'authority'
          ? 'authority'
          : params['sort'] === 'popular'
            ? 'popular'
            : 'catalogue';
      this.apply();
    });
  }

  get heading(): string {
    if (this.viewMode === 'advanced') return 'Advanced catalogue search';
    if (this.viewMode === 'authority') return 'Authority search';
    if (this.viewMode === 'popular') return 'Most popular books';
    return 'Search the catalogue';
  }

  get description(): string {
    if (this.viewMode === 'advanced') return 'Combine title, author, subject, ISBN, and faculty filters to narrow your search.';
    if (this.viewMode === 'authority') return 'Find catalogue records by an author, subject, or title authority.';
    if (this.viewMode === 'popular') return 'Browse the most requested titles in this sample catalogue.';
    return 'Choose a faculty collection or search books by title, author, subject, or ISBN.';
  }

  apply(): void {
    const query = this.query.toLowerCase().trim();
    const authorityTerm = (this.authorityTerm || this.query).toLowerCase().trim();

    this.results = this.data.books
      .filter(book => {
        const searchableFields: Record<string, string[]> = {
          ti: [book.title],
          au: [book.author],
          su: [book.category, book.description],
          nb: [book.isbn],
          kw: [book.title, book.author, book.isbn, book.category, book.description]
        };
        const values = searchableFields[this.field] ?? searchableFields['kw'];
        const generalMatch = !query || values.some(value => value.toLowerCase().includes(query));
        const facultyMatch = !this.faculty || book.faculties?.includes(this.faculty);
        const categoryMatch = !this.category || book.category === this.category;
        const availabilityMatch = !this.availability ||
          (this.availability === 'available' ? book.available > 0 : book.available === 0);
        const advancedMatch =
          (!this.advancedTitle || book.title.toLowerCase().includes(this.advancedTitle.toLowerCase().trim())) &&
          (!this.advancedAuthor || book.author.toLowerCase().includes(this.advancedAuthor.toLowerCase().trim())) &&
          (!this.advancedSubject ||
            (book.category + ' ' + book.description).toLowerCase().includes(this.advancedSubject.toLowerCase().trim())) &&
          (!this.advancedIsbn || book.isbn.includes(this.advancedIsbn.trim()));

        const authorityValues = this.authorityType === 'author'
          ? [book.author]
          : this.authorityType === 'subject'
            ? [book.category, book.description]
            : [book.title];
        const authorityMatch = this.viewMode !== 'authority' || !authorityTerm ||
          authorityValues.some(value => this.authorityOption === 'starts'
            ? value.toLowerCase().startsWith(authorityTerm)
            : value.toLowerCase().includes(authorityTerm));

        return generalMatch && facultyMatch && categoryMatch && availabilityMatch &&
          (this.viewMode !== 'advanced' || advancedMatch) && authorityMatch;
      })
      .sort((a, b) => {
        if (this.sort === 'year') return b.year - a.year;
        if (this.sort === 'popular') return (b.popularity ?? 0) - (a.popularity ?? 0);
        return a.title.localeCompare(b.title);
      });
  }

  clear(): void {
    this.query = '';
    this.field = 'kw';
    this.faculty = '';
    this.category = '';
    this.availability = '';
    this.sort = 'title';
    this.advancedTitle = '';
    this.advancedAuthor = '';
    this.advancedSubject = '';
    this.advancedIsbn = '';
    this.authorityTerm = '';
    this.authorityType = 'author';
    this.authorityOption = 'contains';
    this.viewMode = 'catalogue';
    this.router.navigate(['/catalogue']);
  }
}
