// Define the map
import { LogoComponent } from '../oxford/logo/logo.component';
import { AnnouncementsComponent } from '../oxford/announcements/announcements.component';
import { FooterComponent } from '../oxford/footer/footer.component';
import { TopbarAnnouncementComponent } from '../oxford/topbar-announcement/topbar-announcement.component';
import { LocationInfoLoaderComponent } from '../oxford/location-info-loader/location-info-loader.component';
import { BrowseHelpComponent } from '../oxford/browse-help/browse-help.component';
import { IllCaveatComponent } from '../oxford/ill-caveat/ill-caveat.component';

/**
 * Maps Primo NDE extension points to custom Angular components.
 * Note: `RecordMessageComponent` (<solo-record-message>) and `LibraryH3lpComponent` (<solo-help>)
 * are hosted inside `nde-footer` (FooterComponent) so they are active across all pages.
 * Pickup location customization (blacklist & label rules) is applied by NetworkInterceptorService
 * to AlmaRequest and AlmaItemRequest XHR responses.
 * LocationInfoLoaderComponent dynamically injects library info icons next to library titles using
 * data from config/library-info.config.ts.
 */
export const selectorComponentMap = new Map<string, any>([
	['nde-browse-home-page', BrowseHelpComponent],
	['nde-logo', LogoComponent],
	['custom-announcements-loader', AnnouncementsComponent],
	['custom-topbar-announcement', TopbarAnnouncementComponent],
	['custom-location-info-loader', LocationInfoLoaderComponent],
	['nde-footer', FooterComponent],
	['nde-ill-request-top', IllCaveatComponent]
]);
