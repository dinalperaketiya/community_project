import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SUSL_FACULTIES } from '../../../core/models/faculty.model';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  query = '';
  searchField = 'kw';
  faculty = '';
  readonly faculties = SUSL_FACULTIES;

  constructor(private readonly router: Router, route: ActivatedRoute) {
    route.queryParams.subscribe(params => {
      this.query = params['q'] || '';
      this.searchField = params['field'] || 'kw';
      this.faculty = params['faculty'] || '';
    });
  }

  get activeNav(): string {
    const tree = this.router.parseUrl(this.router.url);
    const query = tree.queryParams;
    const segments = tree.root.children['primary']?.segments.map(segment => segment.path) ?? [];

    if (query['mode'] === 'authority') return 'authority';
    if (query['sort'] === 'popular') return 'popular';
    if (query['advanced'] === 'true' || query['advanced'] === true) return 'advanced';
    if (segments[0] === 'login') return 'sign-in';
    if (segments[0] === 'account' && segments[1] === 'tags') return 'tags';
    if (segments[0] === 'libraries') return 'libraries';
    if (segments[0] === 'e-databases' || segments[0] === 'databases') return 'databases';
    return '';
  }

  search(): void {
    this.router.navigate(['/catalogue'], {
      queryParams: { q: this.query, field: this.searchField, faculty: this.faculty || null }
    });
  }
}
