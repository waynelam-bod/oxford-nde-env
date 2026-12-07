import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Store } from '@ngrx/store';
import { BehaviorSubject, map } from 'rxjs';
import { PrimoStateService } from '@libis/primo-shared-state';
import {
  AccountRecordCustomizationService,
  deliveryRecordUpdates,
  requestsWithoutScanPickup
} from './account-record-customization.service';

describe('AccountRecordCustomizationService', () => {
  it('removes only the pickup line from photocopy requests immutably', () => {
    const requests = [
      { type: 'photocopies', fourthLine: 'Scan room', title: 'Scan request' },
      { type: 'holds', fourthLine: 'Library', title: 'Hold request' }
    ];

    const updated = requestsWithoutScanPickup(requests);

    expect(updated).toEqual([
      { type: 'photocopies', title: 'Scan request' },
      { type: 'holds', fourthLine: 'Library', title: 'Hold request' }
    ]);
    expect(requests[0].fourthLine).toBe('Scan room');
    expect(requestsWithoutScanPickup(updated)).toBeUndefined();
  });

  it('removes BOUND availability and Google holdings, and adds a validated LibGuides link', () => {
    const recordId = 'alma1';
    const records = {
      [recordId]: {
        pnx: {
          display: {
            source: ['LIBGUIDES_DB'],
            description: [
              'For ONLINE ACCESS FROM A DEVICE OUTSIDE THE UNIVERSITY NETWORK OR VIA EDUROAM, please follow https://example.org/access?source=solo.'
            ]
          }
        }
      }
    };
    const deliveries = {
      [recordId]: {
        recordId,
        delivery: {
          holding: [
            { libraryCode: 'GOOGL', subLocationCode: 'GOOGL', availabilityStatus: 'available' },
            { libraryCode: 'WESBL', subLocationCode: 'BOUND', availabilityStatus: 'check_holdings' },
            { libraryCode: 'WESBL', subLocationCode: 'WEST', availabilityStatus: 'available' }
          ],
          electronicServices: [{ packageName: 'Link to Database', serviceUrl: 'https://example.org/database' }]
        }
      }
    };

    const [update] = deliveryRecordUpdates(records, deliveries);
    const delivery = update.delivery;
    const holdings = delivery['holding'] as Record<string, unknown>[];
    const services = delivery['electronicServices'] as Record<string, unknown>[];

    expect(holdings.map(holding => holding['libraryCode'])).toEqual(['WESBL', 'WESBL']);
    expect(holdings[0]['availabilityStatus']).toBe('unavailable');
    expect(holdings[1]['availabilityStatus']).toBe('available');
    expect(services.map(service => service['packageName'])).toEqual([
      'Link to Database',
      'Online access from a device outside the university network or via eduroam'
    ]);
    expect(services[1]['serviceUrl']).toBe('https://example.org/access?source=solo');
    expect(services[1]['serviceType']).toBe('ELECTRONIC');
    expect(deliveryRecordUpdates(records, { [recordId]: update })).toEqual([]);
    expect((deliveries[recordId].delivery.holding as Record<string, unknown>[])[0]['libraryCode']).toBe('GOOGL');
  });

  it('does not create LibGuides links from non-LibGuides records or invalid URLs', () => {
    const records = {
      alma1: { pnx: { display: { source: ['Alma'], description: ['Please follow https://example.org/access'] } } },
      alma2: { pnx: { display: { source: ['LIBGUIDES_DB'], description: ['Please follow javascript:alert(1)'] } } }
    };
    const deliveries = {
      alma1: { recordId: 'alma1', delivery: { electronicServices: [] } },
      alma2: { recordId: 'alma2', delivery: { electronicServices: [] } }
    };

    expect(deliveryRecordUpdates(records, deliveries)).toEqual([]);
  });

  it('dispatches NgRx updates when account data arrives', fakeAsync(() => {
    const state = new BehaviorSubject({
      account: {
        requestsList: [
          { type: 'photocopies', fourthLine: 'Scan room' },
          { type: 'holds', fourthLine: 'Library' }
        ],
        requestsListCounter: 17,
        requestsOffset: 10
      },
      Search: { entities: {} },
      Delivery: { entities: {} }
    });
    const dispatch = jasmine.createSpy('dispatch');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Store,
          useValue: { select: (selector: (value: unknown) => unknown) => state.pipe(map(selector)), dispatch }
        },
        {
          provide: PrimoStateService,
          useValue: { search: { selectAllDocs$: () => state.pipe(map(() => [])) } }
        }
      ]
    });

    const service = TestBed.inject(AccountRecordCustomizationService);
    service.init();
    tick();

    expect(dispatch).toHaveBeenCalledOnceWith({
      type: '[Requests] Done Get Requests List',
      requestsList: [{ type: 'photocopies' }, { type: 'holds', fourthLine: 'Library' }],
      requestsListCounter: 17,
      offset: 10,
      resetTypes: false
    });

    service.ngOnDestroy();
    state.complete();
  }));
});
