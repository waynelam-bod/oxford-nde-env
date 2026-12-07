import { Inject, Injectable, OnDestroy } from '@angular/core';
import { EventType, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslateService } from '@ngx-translate/core';
import { Subscription, auditTime, combineLatest, filter, map, startWith } from 'rxjs';
import { PrimoStateService } from '@libis/primo-shared-state';
import { SHELL_ROUTER } from '../../injection-tokens';

const TRANSLATION_KEY = 'fulldisplay.constants.pnd_url';
// Host action 71996.uu; Delivery reducer calls updateOne({id: delivery.recordId, changes: delivery}).
const UPDATE_DELIVERY = '[Merge-Delivery] Done merge physical Service links into delivery';
const MARKER = 'oxfordPrintAndDeliver';

interface ElectronicService {
  packageName?: string;
  serviceUrl?: string;
  [key: string]: unknown;
}

interface DeliveryEntity {
  recordId: string;
  delivery?: { electronicServices?: ElectronicService[]; [key: string]: unknown };
}

const values = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === 'string');
const first = (value: unknown): string => values(value)[0] ?? '';

function directEldUrl(candidate: string): string | undefined {
  try {
    const url = new URL(candidate.trim());
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') ||
        url.hostname !== 'eld.bodleian.ox.ac.uk' || url.username || url.password || url.pathname === '/') {
      return undefined;
    }
    url.protocol = 'https:';
    return url.toString();
  } catch {
    return undefined;
  }
}

function findEldUrl(pnx: { addata?: { url?: unknown }; display?: { identifier?: unknown } } | undefined,
                    serviceUrl: string): string | undefined {
  const identifierUrls = values(pnx?.display?.identifier)
    .map(identifier => identifier.match(/\$\$CVDC\$\$V(.*?)(?:;\$\$C|$)/i)?.[1])
    .filter((url): url is string => !!url);
  for (const candidate of [...values(pnx?.addata?.url), ...identifierUrls, serviceUrl]) {
    const url = directEldUrl(candidate);
    if (url) return url;
  }
  return undefined;
}

const selectInputs = (
  fullDisplaySelectedId: string | undefined,
  docs: { pnx?: any }[],
  deliveries: Record<string, unknown> | undefined,
  isLoggedIn: boolean | null,
  jwt: string | undefined
) => {
  const records: Record<string, { pnx?: any }> = {};
  for (const [idx, doc] of docs.entries()) {
    // pnx.control.sourcerecordid is just the MMS ID (e.g., 991010939019707026).
    // For matching with deliveries, we need to prepend 'alma' to match the delivery key format.
    const mmsId = (Array.isArray(doc.pnx?.control?.sourcerecordid) ? 
                   doc.pnx?.control?.sourcerecordid[0] : 
                   doc.pnx?.control?.sourcerecordid) || `doc_${idx}`;
    const almaId = typeof mmsId === 'string' && mmsId.match(/^\d+$/) ? `alma${mmsId}` : mmsId;
    records[almaId] = doc;
  }
  return {
    selectedId: fullDisplaySelectedId,
    records,
    deliveries,
    isLoggedIn,
    jwt: jwt ?? null
  };
};

/** Build immutable updates, including removal from previously selected/cached records. */
export function printDeliverUpdates(input: ReturnType<typeof selectInputs>, translatedUrl: unknown,
                                    inFullDisplay = true, onMissingEldUrl?: (id: string) => void): DeliveryEntity[] {
  const { selectedId, records, deliveries, isLoggedIn } = input;
  // Primo stores the JWT JSON-encoded, i.e. wrapped in literal double quotes.
  const jwt = typeof input.jwt === 'string' ? input.jwt.replace(/^"|"$/g, '') : input.jwt;
  const pnx = selectedId ? records?.[selectedId]?.pnx : undefined;
  const display = pnx?.display;
  const isEld = values(display?.type).includes('eld_article') || (
    values(display?.rights).some(right => right.startsWith('Legal Deposit')) &&
    values(display?.identifier).some(identifier => identifier.includes('eld.bodleian.ox.ac.uk'))
  );
  const pnxMmsId = first(pnx?.control?.sourcerecordid);
  
  let destination: URL | undefined;
  if (typeof translatedUrl === 'string' && translatedUrl !== TRANSLATION_KEY) {
    try {
      const url = new URL(translatedUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') destination = url;
    } catch { /* Missing or invalid configuration: remove any previous custom service. */ }
  }

  const updates: DeliveryEntity[] = [];
  for (const [id, entity] of Object.entries(deliveries ?? {}) as [string, DeliveryEntity][]) {
    const original = entity?.delivery?.electronicServices;
    if (!Array.isArray(original)) continue;
    const services = original.filter(service => !service[MARKER]);
    const eldIndex = services.findIndex(service =>
      service.packageName === 'Electronic Legal Deposit' || service.serviceUrl?.includes('eld.bodleian.ox.ac.uk'));
    
    // Check if this is an ELD record. Use display metadata if available;
    // only fall back to checking the ELD service presence if display data isn't loaded yet.
    // If display data is available but doesn't indicate ELD, trust that (don't use ELD service as fallback).
    const hasDisplay = !!display;
    const hasEldService = eldIndex >= 0 && !!services[eldIndex]?.serviceUrl;
    const recordIsEld = isEld || (!hasDisplay && hasEldService);
    
    // Use pnx MMS ID if available. For ELD records without pnx data,
    // the delivery's recordId (Primo's entity key) is typically alma + MMS_ID, which works as a fallback.
    // However, only use the fallback if it appears to be a valid MMS ID (numeric or alma-prefixed numeric).
    const mmsId = pnxMmsId || (id === selectedId && /^\d{15}$|^alma\d{15,}$/.test(entity.recordId) ? entity.recordId : '');
    
    if (inFullDisplay && id === selectedId && recordIsEld && isLoggedIn === true && typeof jwt === 'string' && jwt &&
        mmsId && destination && eldIndex >= 0 && services[eldIndex].serviceUrl) {
      const eldUrl = findEldUrl(pnx, services[eldIndex].serviceUrl!);
      if (!eldUrl) {
        onMissingEldUrl?.(id);
      } else {
        const url = new URL(destination);
        url.searchParams.set('mms_id', mmsId);
        url.searchParams.set('title', first(display?.title));
        url.searchParams.set('author', first(display?.creator).split('$$Q')[0]);
        url.searchParams.set('link', eldUrl);
        url.searchParams.set('jwt', jwt);
        services.splice(eldIndex + 1, 0, {
          [MARKER]: true,
          adaptorid: 'ALMA_01',
          serviceUrl: url.toString(),
          licenceExist: 'false',
          packageName: 'Print & Deliver',
          availiability: '',
          publicNote: 'To order and receive printed copies of electronic Legal Deposit (eLD) content to your postal address',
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
        });
      }
    }
    // Unchanged inputs and our own dispatch must not cause another store update.
    if (JSON.stringify(original) !== JSON.stringify(services)) {
      updates.push({ recordId: entity.recordId, delivery: { ...entity.delivery, electronicServices: services } });
    }
  }
  return updates;
}

@Injectable({ providedIn: 'root' })
export class PrintDeliverService implements OnDestroy {
  private subscription?: Subscription;
  private warnedMissingEldUrlFor?: string;

  constructor(
    private readonly store: Store,
    private readonly primo: PrimoStateService,
    private readonly translate: TranslateService,
    @Inject(SHELL_ROUTER) private readonly router: Router
  ) {}

  init(): void {
    if (this.subscription) return;
    this.subscription = combineLatest([
      this.store.select((state: any) => state?.['full-display']?.selectedRecordId),
      this.primo.search.selectAllDocs$(),
      this.store.select((state: any) => state?.Delivery?.entities),
      this.primo.user.selectIsLoggedIn$(),
      this.primo.user.selectJwt$(),
      this.translate.stream(TRANSLATION_KEY),
      this.router.events.pipe(
        filter(event => event.type === EventType.NavigationStart || event.type === EventType.NavigationEnd),
        map(event => event.type === EventType.NavigationEnd && this.isFullDisplay(event.urlAfterRedirects)),
        startWith(this.isFullDisplay(this.router.url))
      )
    ]).pipe(auditTime(0)).subscribe(([fullDisplaySelectedId, docs, deliveries, isLoggedIn, jwt, url, inFullDisplay]) => {
      const input = selectInputs(fullDisplaySelectedId, docs, deliveries, isLoggedIn, jwt);
      for (const delivery of printDeliverUpdates(input, url, inFullDisplay, id => {
        if (this.warnedMissingEldUrlFor !== id) {
          console.warn('Print & Deliver: no direct ELD URL found for record', id);
          this.warnedMissingEldUrlFor = id;
        }
      })) {
        this.store.dispatch({ type: UPDATE_DELIVERY, delivery });
      }
    });
  }

  private isFullDisplay(url: string): boolean {
    return /(?:^|\/)fulldisplay(?:[/?#]|$)/.test(url);
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
  }
}
