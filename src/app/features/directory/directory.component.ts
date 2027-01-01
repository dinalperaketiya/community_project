import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface LibraryLocation {
  name: string;
  detail: string;
  phone?: string;
}

@Component({
  selector: 'app-directory',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './directory.component.html',
  styleUrl: './directory.component.scss'
})
export class DirectoryComponent {
  readonly libraries: LibraryLocation[] = [
    { name: 'Faculty Library of Agricultural Sciences', detail: 'Faculty collection and study resources' },
    { name: 'Faculty Library of Management Studies', detail: 'Management and business collections' },
    { name: 'Main Library', detail: 'Main University campus · P.O. Box 02 · Belihuloya', phone: '+94 45 228 0045' },
    { name: 'Medical Faculty Library', detail: 'Faculty collection and study resources' }
  ];
}
