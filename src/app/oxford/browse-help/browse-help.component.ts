import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The host's browse-search NgRX status mounts this hook only on the browse home page. */
@Component({
  selector: 'solo-browse-help',
  standalone: true,
  templateUrl: './browse-help.component.html',
  styleUrl: './browse-help.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BrowseHelpComponent {}
