import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogueService } from '../../core/services/catalogue.service';
import { Book } from '../../core/models/book.model';

@Component({
  selector: 'app-book-details',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './book-details.component.html',
  styleUrl: './book-details.component.scss'
})
export class BookDetailsComponent {
  book: Book | undefined;

  constructor(route: ActivatedRoute, data: CatalogueService) {
    this.book = data.getById(route.snapshot.paramMap.get('id') || '');
  }
}
