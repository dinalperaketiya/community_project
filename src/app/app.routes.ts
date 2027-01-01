import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent) },
  { path: 'catalogue', loadComponent: () => import('./features/catalogue/catalogue.component').then(m => m.CatalogueComponent) },
  { path: 'book/:id', loadComponent: () => import('./features/book-details/book-details.component').then(m => m.BookDetailsComponent) },
  { path: 'e-databases', loadComponent: () => import('./features/databases/databases.component').then(m => m.DatabasesComponent) },
  { path: 'databases', redirectTo: 'e-databases' },
  { path: 'libraries', loadComponent: () => import('./features/directory/directory.component').then(m => m.DirectoryComponent) },
  { path: 'dashboard', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'summary' } },
  { path: 'account', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'account/charges', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'charges' } },
  { path: 'account/personal-details', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'personal' } },
  { path: 'account/tags', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'tags' } },
  { path: 'account/change-password', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'password' } },
  { path: 'account/search-history', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'searches' } },
  { path: 'account/checkout-history', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'checkouts' } },
  { path: 'account/purchase-suggestions', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'suggestions' } },
  { path: 'account/messaging', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'messaging' } },
  { path: 'account/lists', loadComponent: () => import('./features/account/account.component').then(m => m.AccountComponent), data: { view: 'lists' } },
  { path: 'past-papers', loadComponent: () => import('./features/placeholder/placeholder.component').then(m => m.PlaceholderComponent), data: { title: 'Past examination papers', description: 'Browse study resources and past examination papers from the library.' } },
  { path: 'research', loadComponent: () => import('./features/placeholder/placeholder.component').then(m => m.PlaceholderComponent), data: { title: 'E-Repository', description: 'Explore research and publications from the university community.' } },
  { path: 'borrowed-books', redirectTo: 'account/checkout-history' },
  { path: 'login', loadComponent: () => import('./features/auth/auth.component').then(m => m.AuthComponent) },
  { path: '**', redirectTo: '' }
];
