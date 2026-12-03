import { Injectable, OnDestroy } from '@angular/core';
import { Store, createSelector } from '@ngrx/store';
import { Subscription, auditTime } from 'rxjs';

const UPDATE_REQUESTS = '[Requests] Done Get Requests List';
const UPDATE_DELIVERY = '[Merge-Delivery] Done merge physical Service links into delivery';
const EDELIVERY_MARKER = 'oxfordLibGuidesEDelivery';
const EDELIVERY_PACKAGE_NAME = 'Online access from a device outside the university network or via eduroam';
const EDELIVERY_DESCRIPTION = 'online access from a device outside the university network or via eduroam';

interface AccountState {
  requestsList?: unknown;
  requestsListCounter?: number;
  requestsOffset?: number;
}

interface AppState {
  account?: AccountState;
  Search?: { entities?: Record<string, unknown> };
  Delivery?: { entities?: Record<string, unknown> };
}

interface DeliveryEntity extends Record<string, unknown> {
  recordId: string;
  delivery: Record<string, unknown>;
}

interface DeliveryInputs {
  records: Record<string, unknown> | undefined;
  deliveries: Record<string, unknown> | undefined;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const selectAccount = createSelector(
  (state: AppState) => state.account,
  account => account
);

const selectDeliveryInputs = createSelector(
  (state: AppState) => state.Search?.entities,
  (state: AppState) => state.Delivery?.entities,
  (records, deliveries): DeliveryInputs => ({ records, deliveries })
);

export function requestsWithoutScanPickup(value: unknown): unknown[] | undefined {
  if (!Array.isArray(value)) return undefined;

  let changed = false;
  const requests = value.map((request: unknown) => {
    if (!isRecord(request) || request['type'] !== 'photocopies' || !('fourthLine' in request)) {
      return request;
    }

    changed = true;
    const withoutPickup = { ...request };
    delete withoutPickup['fourthLine'];
    return withoutPickup;
  });

  return changed ? requests : undefined;
}

function eDeliveryUrl(record: unknown): string | undefined {
  if (!isRecord(record) || !isRecord(record['pnx'])) return undefined;

  const pnx = record['pnx'];
  if (!isRecord(pnx['display'])) return undefined;

  const display = pnx['display'];
  const sources = Array.isArray(display['source']) ? display['source'] : [display['source']];
  if (!sources.includes('LIBGUIDES_DB')) return undefined;

  const descriptions = Array.isArray(display['description']) ? display['description'] : [display['description']];
  for (const description of descriptions) {
    if (typeof description !== 'string') continue;

    const phrase = new RegExp(EDELIVERY_DESCRIPTION, 'i');
    const match = phrase.exec(description);
    if (!match || match.index === undefined) continue;

    const afterPhrase = description.slice(match.index + match[0].length);
    const urlMatch = /please\s+follow\s*:?\s*(https?:\/\/[^\s<>"']+)/i.exec(afterPhrase);
    if (!urlMatch) continue;

    const candidate = urlMatch[1].replace(/[.,;!?]+$/, '');
    try {
      const url = new URL(candidate);
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
    } catch {
      continue;
    }
  }

  return undefined;
}

function createEDeliveryService(serviceUrl: string): Record<string, unknown> {
  return {
    [EDELIVERY_MARKER]: true,
    adaptorid: 'ALMA_01',
    serviceUrl,
    licenceExist: 'false',
    packageName: EDELIVERY_PACKAGE_NAME,
    availiability: '',
    publicNote: '',
    hasAccess: false,
    serviceType: 'ELECTRONIC',
    registrationRequired: false,
    numberOfFiles: 0,
    cdlItemAvailable: false,
    cdl: false,
    ndeCdlSessionActive: false,
    fromNetwork: false,
    displayInEmbedViewer: true,
    collapse: false,
    displayExternalViewer: false,
    shouldDisplayInDigitalViewer: false
  };
}

function updateHoldings(value: unknown): unknown[] | undefined {
  if (!Array.isArray(value)) return undefined;

  let changed = false;
  const holdings: unknown[] = [];
  for (const holding of value) {
    if (isRecord(holding) && holding['libraryCode'] === 'GOOGL') {
      changed = true;
      continue;
    }

    if (isRecord(holding) && holding['subLocationCode'] === 'BOUND' && holding['availabilityStatus'] !== 'unavailable') {
      // The host renders undefined as a missing translation key instead of hiding the status.
      holdings.push({ ...holding, availabilityStatus: 'unavailable' });
      changed = true;
      continue;
    }

    holdings.push(holding);
  }

  return changed ? holdings : undefined;
}

export function deliveryRecordUpdates(
  records: Record<string, unknown> | undefined,
  deliveries: Record<string, unknown> | undefined
): DeliveryEntity[] {
  const updates: DeliveryEntity[] = [];

  for (const [id, value] of Object.entries(deliveries ?? {})) {
    if (!isRecord(value) || typeof value['recordId'] !== 'string' || !isRecord(value['delivery'])) continue;

    const entity = value as DeliveryEntity;
    const delivery = entity.delivery;
    const changes: Record<string, unknown> = {};

    const holdings = updateHoldings(delivery['holding']);
    if (holdings) changes['holding'] = holdings;

    const originalServices = Array.isArray(delivery['electronicServices']) ? delivery['electronicServices'] : undefined;
    const services = (originalServices ?? []).filter(service => !isRecord(service) || service[EDELIVERY_MARKER] !== true);
    const url = eDeliveryUrl(records?.[id]);
    if (url) {
      const databaseLinkIndex = services.findIndex(service =>
        isRecord(service) && service['packageName'] === 'Link to Database'
      );
      services.splice(databaseLinkIndex >= 0 ? databaseLinkIndex + 1 : services.length, 0, createEDeliveryService(url));
    }
    if ((originalServices !== undefined || url) && JSON.stringify(originalServices ?? []) !== JSON.stringify(services)) {
      changes['electronicServices'] = services;
    }

    if (Object.keys(changes).length) {
      updates.push({ ...entity, delivery: { ...delivery, ...changes } });
    }
  }

  return updates;
}

@Injectable({ providedIn: 'root' })
export class AccountRecordCustomizationService implements OnDestroy {
  private subscription?: Subscription;

  constructor(private readonly store: Store<AppState>) {}

  init(): void {
    if (this.subscription) return;
    this.subscription = new Subscription();
    this.subscription.add(
      this.store.select(selectAccount).pipe(auditTime(0)).subscribe(account => {
        if (!account) return;
        const requestsList = requestsWithoutScanPickup(account.requestsList);
        if (!requestsList) return;

        this.store.dispatch({
          type: UPDATE_REQUESTS,
          requestsList,
          requestsListCounter: account.requestsListCounter,
          offset: account.requestsOffset,
          resetTypes: false
        });
      })
    );
    this.subscription.add(
      this.store.select(selectDeliveryInputs).pipe(auditTime(0)).subscribe(({ records, deliveries }) => {
        for (const delivery of deliveryRecordUpdates(records, deliveries)) {
          this.store.dispatch({ type: UPDATE_DELIVERY, delivery });
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
  }
}
