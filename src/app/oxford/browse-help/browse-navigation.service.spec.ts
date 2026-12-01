import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { DefaultUrlSerializer, EventType, NavigationEnd, NavigationStart } from '@angular/router';
import { Store } from '@ngrx/store';
import { BehaviorSubject, Subject } from 'rxjs';
import { SHELL_ROUTER } from '../../injection-tokens';
import { BrowseNavigationService } from './browse-navigation.service';

describe('BrowseNavigationService', () => {
  it('resets native browse results and late responses only on the landing page', fakeAsync(() => {
    const events = new Subject<NavigationStart | NavigationEnd>();
    const dispatch = jasmine.createSpy('dispatch');
    const serializer = new DefaultUrlSerializer();
    const browse = new BehaviorSubject({ status: 'success' });
    TestBed.configureTestingModule({ providers: [
      { provide: Store, useValue: { dispatch, select: () => browse } },
      { provide: SHELL_ROUTER, useValue: { events, parseUrl: (url: string) => serializer.parse(url) } }
    ] });
    const service = TestBed.inject(BrowseNavigationService);
    service.init();
    service.init();

    events.next(new NavigationStart(1, '/nde/browse'));
    events.next(new NavigationEnd(2, '/nde/browse?browseQuery=harry', '/nde/browse?browseQuery=harry'));
    events.next(new NavigationEnd(3, '/nde/search', '/nde/search'));
    tick();
    expect(dispatch).not.toHaveBeenCalled();

    // A host event can have a different class identity from the remote router.
    events.next({ type: EventType.NavigationEnd, id: 4,
      url: '/browse?vid=44OXF_INST:SOLO_NDE&lang=en',
      urlAfterRedirects: '/browse?vid=44OXF_INST:SOLO_NDE&lang=en' });
    tick();
    expect(dispatch).toHaveBeenCalledOnceWith({ type: '[Browse Search] Reset Browse Search' });

    browse.next({ status: 'pending' });
    tick();
    expect(dispatch).toHaveBeenCalledTimes(1);
    browse.next({ status: 'success' });
    tick();
    expect(dispatch).toHaveBeenCalledTimes(2);

    service.ngOnDestroy();
    events.next(new NavigationEnd(5, '/nde/browse', '/nde/browse'));
    tick();
    expect(dispatch).toHaveBeenCalledTimes(2);
  }));
});
