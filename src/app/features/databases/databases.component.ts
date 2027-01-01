import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface DatabaseLink {
  name: string;
  description: string;
  url: string;
  access?: string;
}

@Component({
  selector: 'app-databases',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './databases.component.html',
  styleUrl: './databases.component.scss'
})
export class DatabasesComponent {
  readonly trials: DatabaseLink[] = [
    { name: 'Nature Platform', description: 'Research journals and academic publications from Nature.', url: 'https://www.nature.com/' },
    { name: 'Springer Link Platform', description: 'Scientific journals, books, series, protocols, and reference works.', url: 'https://link.springer.com/' },
    { name: 'ScienceDirect', description: 'A broad collection of scientific and academic journal articles.', url: 'https://www.sciencedirect.com/' }
  ];

  readonly subscribed: DatabaseLink[] = [
    { name: 'Emerald Insight', description: 'Journals and books across business, management, and related subjects.', url: 'https://www.emerald.com/', access: 'Campus and approved off-campus access' },
    { name: 'Wiley Online Library', description: 'Multidisciplinary resources in life, physical, health, and social sciences.', url: 'https://onlinelibrary.wiley.com/' },
    { name: 'Oxford University Press', description: 'Academic journals, books, reference works, and learning resources.', url: 'https://academic.oup.com/', access: 'Approved off-campus access' },
    { name: 'Sri Lanka Journals Online', description: 'Research journals published in Sri Lanka, including SUSL publications.', url: 'https://www.sljol.info/' },
    { name: 'SAGE Research Methods', description: 'Guidance and materials for planning and carrying out research.', url: 'https://methods.sagepub.com/' },
    { name: 'Taylor & Francis Online', description: 'Journal content across humanities, social sciences, and STEM subjects.', url: 'https://www.tandfonline.com/', access: 'Campus and approved off-campus access' }
  ];

  readonly expired: DatabaseLink[] = [
    { name: 'JoVE', description: 'Video resources for science education and research.', url: 'https://www.jove.com/' }
  ];
}
