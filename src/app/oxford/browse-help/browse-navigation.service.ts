import { Inject, Injectable, OnDestroy } from '@angular/core';
import { EventType, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subscription, auditTime, combineLatest, filter, map, startWith } from 'rxjs';
import { SHELL_ROUTER } from '../../injection-tokens';

@Injectable({ providedIn: 'root' })
export class BrowseNavigationService implements OnDestroy {
  private subscription?: Subscription;

  constructor(private readonly store: Store,
              @Inject(SHELL_ROUTER) private readonly router: Router) {}

  init(): void {
    if (this.subscription) return;
    const landingPage$ = this.router.events.pipe(
      // Host and remote may load separate router class identities.
      filter(event => event.type === EventType.NavigationStart || event.type === EventType.NavigationEnd),
      map(event => {
        if (event.type !== EventType.NavigationEnd) return false;
        const url = this.router.parseUrl(event.urlAfterRedirects);
        // Angular's shell URL is relative to its /nde/ base href.
        const path = url.root.children['primary']?.segments.map(segment => segment.path).join('/');
        return (path === 'browse' || path === 'nde/browse') &&
          !url.queryParams['browseQuery'];
      }),
      startWith(false)
    );
    this.subscription = combineLatest([
      landingPage$, this.store.select((state: any) => state?.['browse-search'])
    ]).pipe(auditTime(0)).subscribe(([landingPage, browse]) => {
      if (landingPage && browse && (browse.status !== 'pending' || browse.searchResultsData || browse.browseSearchParams)) {
        // The host retains results on history navigation to an empty browse URL.
        // Also reset late search responses after returning. The native reset
        // preserves scopes and restores the browse home hook.
        this.store.dispatch({ type: '[Browse Search] Reset Browse Search' });
      }
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
  }
}
