import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon'; 
import { LibraryH3lpComponent } from './library-h3lp/library-h3lp.component';
import { RecordMessageComponent } from '../record-message/record-message.component';
import { LocationInfoLoaderComponent } from '../location-info-loader/location-info-loader.component';
import { AssetBaseService } from '../../services/asset-base.service';

@Component({
  selector: 'nde-footer',
  standalone: true,
  imports: [MatIconModule, LibraryH3lpComponent, RecordMessageComponent, LocationInfoLoaderComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterComponent {
  readonly logoSrc: string;

  constructor(assetBaseService: AssetBaseService) {
    this.logoSrc = assetBaseService.resolveAssetUrl('assets/images/bodleian-logo-low.png');
  }

  openChat(event: Event): boolean {
    event.preventDefault();
    if (typeof window === 'undefined') {
      return false;
    }
    window.open(
      'https://eu.libraryh3lp.com/chat/bodleian-livechat@chat.eu.libraryh3lp.com?identity=Bodleian+Libraries&skin=14009',
      'chat',
      'resizable=1,width=420,height=450'
    );
    return false;
  }
}
