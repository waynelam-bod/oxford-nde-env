import { TestBed } from '@angular/core/testing';
import { Store } from '@ngrx/store';
import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';
import { RecordTypeService } from './record-type.service';

describe('RecordTypeService', () => {
  it('waits for search data and resolves an alternative record ID once', () => {
    const state = new BehaviorSubject<any>({ Search: { ids: [], entities: {} } });
    TestBed.configureTestingModule({
      providers: [{
        provide: Store,
        useValue: { select: (selector: (value: any) => unknown) => state.pipe(map(selector), distinctUntilChanged()) }
      }]
    });
    const service = TestBed.inject(RecordTypeService);
    const results: unknown[] = [];
    service.getRecordTypeById('123').subscribe(result => results.push(result));
    expect(results).toEqual([]);

    const pnx = { control: { recordid: ['alma123'], originalsourceid: ['oai:libguides.com:az1'] } };
    state.next({ Search: { ids: ['alma123'], entities: { alma123: { pnx } } } });
    expect(results).toEqual([{ recordType: 'LIBGUIDES', pnx }]);

    state.next({ Search: { ids: ['alma123'], entities: { alma123: { pnx: {} } } } });
    expect(results.length).toBe(1);
    state.complete();
  });

  it('uses the single current record for a one-time decision', () => {
    const pnx = { display: { rights: ['Legal Deposit'], type: ['map'] } };
    const state = new BehaviorSubject<any>({ Search: { ids: ['alma1'], entities: { alma1: { pnx } } } });
    TestBed.configureTestingModule({
      providers: [{
        provide: Store,
        useValue: { select: (selector: (value: any) => unknown) => state.pipe(map(selector), distinctUntilChanged()) }
      }]
    });
    const results: unknown[] = [];
    TestBed.inject(RecordTypeService).getCurrentRecordType().subscribe(result => results.push(result));
    state.next({ Search: { ids: [], entities: {} } });
    expect(results).toEqual([{ recordType: 'ELDMAP', pnx }]);
    state.complete();
  });
});
