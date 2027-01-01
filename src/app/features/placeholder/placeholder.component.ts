import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-placeholder',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './placeholder.component.html',
  styleUrl: './placeholder.component.scss'
})
export class PlaceholderComponent {
  title = 'Library resources';
  description = 'Explore resources and services from the university library.';

  constructor(route: ActivatedRoute) {
    this.title = route.snapshot.data['title'] || this.title;
    this.description = route.snapshot.data['description'] || this.description;
  }
}
