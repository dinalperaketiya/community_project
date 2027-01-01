import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  query = '';

  readonly news = [
    { title: 'New books', category: 'Library collection', text: 'Explore recent additions selected for students and researchers.' },
    { title: 'Research support', category: 'Services', text: 'Find guidance and resources for your next research project.' },
    { title: 'Digital resources', category: 'Online access', text: 'Discover journals, databases, and other online learning tools.' }
  ];

  constructor(private readonly router: Router) {}

  searchCatalogue(): void {
    this.router.navigate(['/catalogue'], { queryParams: { q: this.query } });
  }
}
