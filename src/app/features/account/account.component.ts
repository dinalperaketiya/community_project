import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss'
})
export class AccountComponent {
  view = 'summary';
  listMode: 'mine' | 'public' = 'mine';

  readonly titles: Record<string, string> = {
    summary: 'Your summary',
    charges: 'Your charges',
    personal: 'Your personal details',
    tags: 'Your tags',
    password: 'Change password',
    searches: 'Search history',
    checkouts: 'Checkout history',
    suggestions: 'Your purchase suggestions',
    messaging: 'Your messaging settings',
    lists: 'Lists'
  };

  constructor(route: ActivatedRoute) {
    route.data.subscribe(data => this.view = data['view'] ?? 'summary');
  }

  get title(): string {
    return this.titles[this.view] ?? 'Your account';
  }
}
