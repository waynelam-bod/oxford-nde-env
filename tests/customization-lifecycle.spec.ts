import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// An isolated service baseline, not a substitute for the host protocol in testing.md.
// Bundle actual source without changing production code or requiring a dev server.
interface CustomizationSample {
  route: 'isolated-full-display';
  fixtureSize: { deliveries: number; cards: number };
  phase: 'warm' | 'unrelated-burst' | 'cache-replacement' | 'idle' | 'disposed';
  trial: number;
  counters: Record<string, number>;
  durationMs: number;
  resources: { observers: number; subscriptions: number; nodes: number };
}

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

// Discovery is deliberately separate from readiness: at most three changed native
// queries, plus one fresh-context confirmation only if a mixed fixture is found.
test('real-host bounded mixed-fixture discovery', async ({ browser }, testInfo) => {
  test.skip(process.env.OXFORD_HOST_DISCOVERY !== '1', 'Requires the documented local proxy');
  test.setTimeout(240_000);
  const candidates = ['Oxford reference', 'early English books', 'British history online'];
  const attempts: unknown[] = [];
  let verifiedQuery: string | null = null;
  const probe = async (term: string) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    try {
      await page.goto('http://127.0.0.1:4201/nde/home?vid=44OXF_INST:SOLO_NDE&lang=en',
        { waitUntil: 'domcontentloaded', timeout: 15_000 });
      await page.locator('solo-help').first().waitFor({ state: 'attached', timeout: 20_000 });
      await page.evaluate(() => {
        const injector = (document.querySelector('nde-footer') as any)?.ngElementStrategy?.injector;
        const services = Object.fromEntries([...injector.records.entries() as Iterable<[any, any]>]
          .filter(([token, record]) => token?.name && record?.value)
          .map(([token, record]) => [token.name, record.value]));
        const probe: any = { classifier: services.RecordTypeService };
        (window as any).__customizationDiscovery = probe;
        probe.subscription = services.PrintDeliverService.store.subscribe((state: unknown) => { probe.state = state; });
      });
      const input = page.locator('input[placeholder="Enter your search here"]').first();
      await input.fill(term, { timeout: 10_000 });
      await input.press('Enter');
      await page.waitForFunction(term => {
        const state = (window as any).__customizationDiscovery.state;
        return location.pathname.endsWith('/search') && state.Search?.status === 'success' &&
          JSON.stringify(state.Search?.searchParams || {}).includes(term) &&
          document.querySelectorAll('nde-search-result-item-container .search-result-item.card').length === 10;
      }, term, { timeout: 20_000 });
      const snapshot = () => page.evaluate(async () => {
        const { state, classifier } = (window as any).__customizationDiscovery;
        const entities = state.Search?.entities || {};
        const cards = [...document.querySelectorAll('nde-search-result-item-container .search-result-item.card')];
        // Resolve each rendered card, not the whole cache: cached off-page records
        // must never satisfy the same-page mixed-class prerequisite.
        const records = cards.map(card => {
          const link = card.querySelector<HTMLAnchorElement>('a[href*="/nde/fulldisplay"]');
          const id = link && new URL(link.href, location.origin).searchParams.get('docid');
          if (!id) return undefined;
          return entities[id] || Object.entries<any>(entities).find(([key, record]) => {
            const pnxId = record?.pnx?.control?.recordid?.[0] || record?.pnx?.search?.recordid?.[0];
            const cleanId = id.replace(/^alma/i, '');
            return pnxId === id || (cleanId && (key.endsWith(cleanId) || pnxId?.endsWith(cleanId)));
          })?.[1];
        });
        const classes: Record<string, number> = {};
        for (const record of records) {
          if (!record?.pnx) continue;
          const type = classifier.detectRecordType(record.pnx) || 'ordinary';
          classes[type] = (classes[type] || 0) + 1;
        }
        const bytes = new TextEncoder().encode(JSON.stringify(records.map(record => record?.pnx || null)));
        const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
          b => b.toString(16).padStart(2, '0')).join('');
        return { classes, cards: cards.length, resolved: records.filter(record => record?.pnx).length,
          cachedRecords: Object.keys(entities).length,
          deliveries: Object.keys(state.Delivery?.entities || {}).length, hash };
      });
      const first = await snapshot();
      await page.waitForTimeout(1_000);
      const second = await snapshot();
      const stable = JSON.stringify(first) === JSON.stringify(second);
      const mixed = second.resolved === 10 && !!second.classes.LIBGUIDES && !!second.classes.ordinary &&
        Object.keys(second.classes).some(key => key.startsWith('ELD'));
      const result = { query: term, first, second, stable, mixed };
      attempts.push(result);
      return result;
    } catch (error) {
      // Never retain exception messages: browser errors can contain URLs/DOM text.
      attempts.push({ query: term, failure: error instanceof Error ? error.name : 'UnknownError' });
      return null;
    } finally {
      await page.evaluate(() => (window as any).__customizationDiscovery?.subscription?.unsubscribe()).catch(() => {});
      await context.close();
    }
  };
  try {
    for (const term of candidates) {
      const candidate = await probe(term);
      if (!candidate?.mixed || !candidate.stable) continue;
      const confirmation = await probe(term);
      if (confirmation?.mixed && confirmation.stable &&
          JSON.stringify(candidate.second) === JSON.stringify(confirmation.second)) verifiedQuery = term;
      // One confirmation is the bound even if the host fixture changed underneath us.
      break;
    }
  } finally {
    const path = testInfo.outputPath('customization-fixture-discovery.json');
    await writeFile(path, JSON.stringify({ browser: browser.version(), viewport: { width: 1440, height: 900 },
      environment: 'local development proxy; fresh guest context per native query; no throttling',
      candidates, verifiedQuery, attempts }, null, 2));
    await testInfo.attach('customization-fixture-discovery.json', { path, contentType: 'application/json' });
  }
  expect(verifiedQuery !== null, 'No verified same-page mixed fixture; stop before readiness or long trials').toBe(true);
});

// Opt-in bounded gate. Do not spend five trials measuring an unsuitable host fixture.
// This uses Angular development metadata only in the local proxy; it is not a host API.
test('real-host phase-01 readiness', async ({ page, browser }, testInfo) => {
  test.skip(process.env.OXFORD_HOST_PREFLIGHT !== '1', 'Requires the documented local proxy');
  const mixedQuery = process.env.OXFORD_BASELINE_QUERY?.trim();
  expect(!!mixedQuery, 'Set OXFORD_BASELINE_QUERY only after same-page fixture verification; no failed default retry').toBe(true);
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const samples: unknown[] = [];
  const fixtures: { queryClass: string; classes: Record<string, number>; records: number;
    deliveries: number; cards: number; hash: string }[] = [];
  let contract: unknown;
  await page.addInitScript(() => {
    const counters = { callbacks: 0, callbackMs: 0, documentQueries: 0, matchedNodes: 0 };
    let activeObservers = 0;
    let inCustomCallback = false;
    // The development proxy puts this checkout's remote in this chunk. Stack-based
    // attribution has overhead; these counts cannot establish uninstrumented latency.
    const fromRemote = () => inCustomCallback || new Error().stack?.includes('/src_bootstrap_ts.js:') === true;
    const Observer = window.MutationObserver;
    const ownedObservers = new WeakSet<MutationObserver>();
    const active = new WeakSet<MutationObserver>();
    const observe = Observer.prototype.observe;
    const disconnect = Observer.prototype.disconnect;
    // Keep native enumerable prototype methods: Zone.js patchClass enumerates
    // them during host startup; subclass overrides hide them from that patch.
    Observer.prototype.observe = function (target, options) {
      observe.call(this, target, options);
      if (ownedObservers.has(this) && !active.has(this)) { activeObservers++; active.add(this); }
    };
    Observer.prototype.disconnect = function () {
      disconnect.call(this);
      if (active.delete(this)) activeObservers--;
    };
    window.MutationObserver = new Proxy(Observer, {
      construct(_target, [callback]: [MutationCallback]) {
        const owned = fromRemote();
        const observer = new Observer((records, observer) => {
          if (!owned) { callback(records, observer); return; }
          const previous = inCustomCallback;
          const start = performance.now();
          inCustomCallback = true;
          counters.callbacks++;
          try { callback(records, observer); }
          finally { counters.callbackMs += performance.now() - start; inCustomCallback = previous; }
        });
        if (owned) ownedObservers.add(observer);
        return observer;
      }
    });
    const query = document.querySelector.bind(document);
    const queryAll = document.querySelectorAll.bind(document);
    document.querySelector = ((selector: string) => {
      const result = query(selector);
      if (fromRemote()) { counters.documentQueries++; counters.matchedNodes += Number(!!result); }
      return result;
    }) as typeof document.querySelector;
    document.querySelectorAll = ((selector: string) => {
      const result = queryAll(selector);
      if (fromRemote()) { counters.documentQueries++; counters.matchedNodes += result.length; }
      return result;
    }) as typeof document.querySelectorAll;
    (window as any).__customizationHostProbe = {
      snapshot: () => ({ ...counters, activeObservers, nodes: document.getElementsByTagName('*').length })
    };
  });
  try {
    const response = await page.goto('http://127.0.0.1:4201/nde/home?vid=44OXF_INST:SOLO_NDE&lang=en',
      { waitUntil: 'domcontentloaded', timeout: 15_000 });
    expect(response?.status()).toBe(200);
    await page.locator('solo-help').first().waitFor({ state: 'attached', timeout: 20_000 });
    contract = await page.evaluate(() => {
      const footer = document.querySelector('nde-footer') as any;
      const injector = footer?.ngElementStrategy?.injector;
      if (!injector?.records) throw new Error('Local development injector metadata unavailable');
      const services = Object.fromEntries([...injector.records.entries() as Iterable<[any, any]>]
        .filter(([token, record]) => token?.name && record?.value)
        .map(([token, record]) => [token.name, record.value]));
      const keys = ['nde-browse-home-page', 'nde-logo', 'custom-announcements-loader',
        'custom-topbar-announcement', 'custom-location-info-loader', 'nde-footer'];
      const probe = (window as any).__customizationHostProbe;
      probe.services = services;
      probe.storeSubscription = services.PrintDeliverService.store.subscribe((state: unknown) => { probe.state = state; });
      return { definitions: keys.map(key => ({ key, defined: !!customElements.get(key) })),
        services: ['HomeBannerService', 'NetworkInterceptorService', 'TopbarAnnouncementService',
          'PrintDeliverService', 'BrowseNavigationService', 'LocationInfoService', 'RecordTypeService']
          .map(key => ({ key, instantiated: !!services[key] })),
        footerConnected: footer.isConnected, headerCount: document.querySelectorAll('nde-header').length };
    });
    samples.push({ phase: 'home-ready', ...await page.evaluate(() => (window as any).__customizationHostProbe.snapshot()) });
    await page.evaluate(async () => {
      const aside = document.createElement('aside');
      document.body.append(aside);
      for (let burst = 0; burst < 10; burst++) {
        aside.append(document.createElement('span'));
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      aside.remove();
    });
    samples.push({ phase: 'home-after-ten-dom-bursts', ...await page.evaluate(() => (window as any).__customizationHostProbe.snapshot()) });
    // Separate bounded probes established ELD and LibGuides availability. The
    // combined candidate must actually render all three classes before long runs.
    for (const [queryClass, term] of [
      ['mixed-candidate', mixedQuery!]]) {
      const input = page.locator('input[placeholder="Enter your search here"]').first();
      await input.fill(term, { timeout: 10_000 });
      await input.press('Enter');
      await page.waitForURL(url => url.pathname.endsWith('/search') &&
        (url.searchParams.get('query') || '').includes(term), { timeout: 10_000 });
      // Wait for the host's query and success state, avoiding previous-query cards.
      await page.waitForFunction((term) => {
        const state = (window as any).__customizationHostProbe.state;
        const input = document.querySelector<HTMLInputElement>('input[placeholder="Enter your search here"]');
        return state.Search?.status === 'success' && input?.value === term &&
          JSON.stringify(state.Search?.searchParams || {}).includes(term) &&
          document.querySelectorAll('nde-search-result-item-container .search-result-item.card').length > 0;
      }, term, { timeout: 20_000 });
      const fixture = await page.evaluate(async () => {
        const { services, state } = (window as any).__customizationHostProbe;
        const classes: Record<string, number> = {};
        const records = Object.values(state.Search?.entities || {}) as any[];
        for (const record of records) {
          const type = services.RecordTypeService.detectRecordType(record.pnx) || 'ordinary';
          classes[type] = (classes[type] || 0) + 1;
        }
        // Hash public guest fixture metadata in-browser; never export the PNX/URLs.
        const bytes = new TextEncoder().encode(JSON.stringify(records.map(record => record.pnx)));
        const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
          b => b.toString(16).padStart(2, '0')).join('');
        return { classes, records: records.length, hash,
          deliveries: Object.keys(state.Delivery?.entities || {}).length,
          cards: document.querySelectorAll('nde-search-result-item-container .search-result-item.card').length,
          fields: { fullDisplay: Object.keys(state['full-display'] || {}), search: Object.keys(state.Search || {}) } };
      });
      const { fields, ...numeric } = fixture;
      fixtures.push({ queryClass, ...numeric });
      samples.push({ phase: queryClass, fields, ...await page.evaluate(() => (window as any).__customizationHostProbe.snapshot()) });
    }
    const mixed = fixtures.at(-1)!;
    expect(mixed.cards, 'Mixed fixture must render ten comparable cards').toBe(10);
    expect(!!mixed.classes.LIBGUIDES && !!mixed.classes.ordinary &&
      Object.keys(mixed.classes).some(key => key.startsWith('ELD')),
    'Real-host gate: supply a stable mixed ELD/LibGuides/ordinary query before five-trial protocol').toBe(true);
  } finally {
    await page.evaluate(() => (window as any).__customizationHostProbe?.storeSubscription?.unsubscribe());
    const path = testInfo.outputPath('customization-host-preflight.json');
    await writeFile(path, JSON.stringify({ browser: browser.version(), viewport: page.viewportSize(),
      environment: 'local development proxy; guest; bounded readiness only; no baseline acceptance',
      contract, fixtures, samples }, null, 2));
    await testInfo.attach('customization-host-preflight.json', { path, contentType: 'application/json' });
    // Suppress Playwright's automatic failure DOM snapshot as well as explicit artifacts.
    await page.goto('about:blank', { timeout: 5_000 });
  }
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`customization service baseline ${viewport.width}`, async ({ page, browser }, testInfo) => {
    test.setTimeout(240_000);
    await page.setViewportSize(viewport);
    const result = await build({
      stdin: {
        contents: `
          import '@angular/compiler';
          export { TopbarAnnouncementService } from './src/app/oxford/topbar-announcement/topbar-announcement.service';
          export { PrintDeliverService, printDeliverUpdates } from './src/app/oxford/print-deliver/print-deliver.service';
          export { BehaviorSubject, Observable, map, distinctUntilChanged } from 'rxjs';
          export { NavigationEnd } from '@angular/router';
        `,
        resolveDir: resolve('.'), sourcefile: 'customization-fixture.ts', loader: 'ts'
      },
      bundle: true, write: false, format: 'iife', globalName: 'customizationFixture',
      platform: 'browser', target: 'es2022', tsconfig: 'tsconfig.app.json'
    });
    const bundle = result.outputFiles[0].text;
    const samples: CustomizationSample[] = [];
    const fixtureHashes: Record<string, string> = {};
    await page.route('http://localhost/__customization_fixture__', route => route.fulfill({
      contentType: 'text/html', body: '<!doctype html><html><head></head><body></body></html>'
    }));

    for (let trial = 1; trial <= 5; trial++) {
      // A fresh document resets Angular state, prototypes and memoization between trials.
      await page.goto('http://localhost/__customization_fixture__');
      await page.addScriptTag({ content: bundle });
      const evidence = await page.evaluate(async ({ trial }) => {
        const api = (window as any).customizationFixture;
        const samples: CustomizationSample[] = [];
        const hashes: Record<string, string> = {};
        const pause = (ms = 0) => new Promise<void>(resolve => setTimeout(resolve, ms));
        const counters = {
          observerCallbacks: 0, callbackMs: 0, documentScans: 0, matchedNodes: 0,
          selectorCalls: 0, selectorEmissions: 0, dispatches: 0,
          transformCalls: 0, stringifyCalls: 0, transformMs: 0,
          longTasks: 0, longTaskMs: 0
        };
        let observers = 0;
        let subscriptions = 0;
        // All observers here belong to the one service under test. Host observers are absent.
        const NativeObserver = window.MutationObserver;
        window.MutationObserver = class extends NativeObserver {
          private active = false;
          constructor(callback: MutationCallback) {
            super((records, observer) => {
              const start = performance.now();
              counters.observerCallbacks++;
              try { callback(records, observer); }
              finally { counters.callbackMs += performance.now() - start; }
            });
          }
          override observe(target: Node, options?: MutationObserverInit): void {
            super.observe(target, options);
            if (!this.active) { observers++; this.active = true; }
          }
          override disconnect(): void {
            super.disconnect();
            if (this.active) { observers--; this.active = false; }
          }
        };
        const query = document.querySelector.bind(document);
        document.querySelector = ((selector: string) => {
          counters.documentScans++;
          const found = query(selector);
          if (found) counters.matchedNodes++;
          return found;
        }) as typeof document.querySelector;
        // Counts matching results, not browser-internal traversal of a selector.
        // Includes only service queries, since fixture code uses retained node references.
        const stringify = JSON.stringify;
        JSON.stringify = ((...args: Parameters<typeof JSON.stringify>) => {
          counters.stringifyCalls++;
          return stringify(...args);
        }) as typeof JSON.stringify;
        const longTasks = new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            counters.longTasks++;
            counters.longTaskMs += entry.duration;
          }
        });
        longTasks.observe({ entryTypes: ['longtask'] });
        const snapshot = (deliveries: number, cards: number, phase: CustomizationSample['phase'],
                          before: typeof counters, start: number) => {
          samples.push({ route: 'isolated-full-display', fixtureSize: { deliveries, cards },
            phase, trial, durationMs: performance.now() - start,
            counters: Object.fromEntries(Object.entries(counters).map(([key, value]) =>
              [key, value - before[key as keyof typeof counters]])),
            resources: { observers, subscriptions, nodes: document.getElementsByTagName('*').length }
          });
        };

        for (const deliveries of [1, 100, 1000]) {
          for (const cards of [10, 100]) {
            document.body.replaceChildren();
            const header = document.createElement('nde-header');
            const unrelated = document.createElement('aside');
            document.body.append(header, unrelated);
            for (let i = 0; i < cards; i++) {
              // Neutral DOM load only; these are not host-rendered record components.
              document.body.append(document.createElement('article'));
            }
            const entities = Object.fromEntries(Array.from({ length: deliveries }, (_, i) => [
              `alma${i}`, { recordId: `alma${i}`, delivery: { electronicServices: [
                { packageName: 'Electronic Legal Deposit', serviceUrl: 'https://eld.bodleian.ox.ac.uk/fixture' }
              ] } }
            ]));
            const input = { selectedId: 'alma0', isLoggedIn: false, jwt: '',
              records: { alma0: { pnx: { control: { sourcerecordid: ['0'] },
                display: { type: ['eld_article'], title: ['Fixture'] } } } }, deliveries: entities };
            // Recursively frozen fixtures detect mutation of nested host-owned payloads.
            const freeze = (value: any): any => {
              if (value && typeof value === 'object') {
                Object.values(value).forEach(freeze);
                Object.freeze(value);
              }
              return value;
            };
            freeze(input);
            const fixture = stringify({ input, cards });
            const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fixture));
            hashes[`${deliveries}/${cards}`] = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
            let current = { 'full-display': { selectedRecordId: input.selectedId },
              Search: { entities: input.records }, Delivery: { entities },
              user: { isLoggedIn: false, jwt: '' } };
            const state = new api.BehaviorSubject(current);
            const translations = new api.BehaviorSubject('https://example.org/print');
            const events = new api.BehaviorSubject(new api.NavigationEnd(1, '/nde/fulldisplay', '/nde/fulldisplay'));
            const store = {
              select: (selector: (state: unknown) => unknown) => new api.Observable((subscriber: any) => {
                subscriptions++;
                const sub = state.pipe(api.map((value: unknown) => {
                  counters.selectorCalls++;
                  return selector(value);
                }), api.distinctUntilChanged()).subscribe((value: unknown) => {
                  counters.selectorEmissions++; subscriber.next(value);
                });
                return () => { subscriptions--; sub.unsubscribe(); };
              }),
              dispatch: () => { counters.dispatches++; }
            };
            const delivery = new api.PrintDeliverService(store, { stream: () => translations },
              { events, url: '/nde/fulldisplay' });
            const topbar = new api.TopbarAnnouncementService();
            let before = { ...counters };
            let start = performance.now();
            delivery.init(); delivery.init(); topbar.init(); topbar.init();
            await pause(20);
            snapshot(deliveries, cards, 'warm', before, start);
            if (header.children.length !== 1 || observers !== 1 || subscriptions !== 1) {
              throw new Error('Initialization ownership or topbar placement changed');
            }
            before = { ...counters }; start = performance.now();
            for (let cycle = 0; cycle < 10; cycle++) {
              // Same selected references: analogous to unrelated host store emissions.
              state.next({ ...current, unrelated: cycle });
              unrelated.append(document.createElement('span'));
              await pause();
            }
            snapshot(deliveries, cards, 'unrelated-burst', before, start);
            before = { ...counters }; start = performance.now();
            for (let cycle = 0; cycle < 10; cycle++) {
              current = { ...current, Delivery: { entities: { ...entities } } };
              state.next(current);
              // Direct transform probe is separate from service-triggered transforms.
              const transformStart = performance.now();
              counters.transformCalls++;
              if (api.printDeliverUpdates(input, 'https://example.org/print').length !== 0) {
                throw new Error('Guest fixture unexpectedly changed delivery');
              }
              counters.transformMs += performance.now() - transformStart;
              await pause();
            }
            snapshot(deliveries, cards, 'cache-replacement', before, start);
            // Thirty seconds idle per trial at the largest fixture, after warm-up.
            if (deliveries === 1000 && cards === 100) {
              before = { ...counters }; start = performance.now();
              await pause(30_000);
              snapshot(deliveries, cards, 'idle', before, start);
            }
            delivery.ngOnDestroy(); topbar.ngOnDestroy();
            before = { ...counters }; start = performance.now();
            state.next({ ...current }); translations.next('https://example.org/changed');
            unrelated.append(document.createElement('span'));
            await pause(20);
            snapshot(deliveries, cards, 'disposed', before, start);
            if (Number(observers) !== 0 || Number(subscriptions) !== 0 || counters.dispatches !== 0 ||
                counters.observerCallbacks !== before.observerCallbacks) {
              throw new Error('Guest dispatch or callback/subscription after disposal');
            }
            state.complete(); translations.complete(); events.complete();
          }
        }
        longTasks.disconnect();
        JSON.stringify = stringify;
        return { samples, hashes };
      }, { trial });
      samples.push(...evidence.samples);
      for (const [key, hash] of Object.entries(evidence.hashes)) {
        if (fixtureHashes[key]) expect(hash).toBe(fixtureHashes[key]);
        fixtureHashes[key] = hash;
      }
    }
    const sanitized = { browser: browser.version(), viewport, trials: 5,
      environment: 'isolated esbuild service fixture; guest; no host; no throttling; fresh document per trial',
      bundleSha256: createHash('sha256').update(bundle).digest('hex'), fixtureHashes, samples };
    const evidencePath = testInfo.outputPath('customization-baseline.json');
    await writeFile(evidencePath, JSON.stringify(sanitized, null, 2));
    await testInfo.attach('customization-baseline.json', {
      path: evidencePath, contentType: 'application/json'
    });
    expect(samples).toHaveLength(125); // 6 fixtures * 4 phases + one idle, across five trials.
    expect(samples.filter(sample => sample.phase === 'disposed').every(sample =>
      sample.resources.observers === 0 && sample.resources.subscriptions === 0)).toBe(true);
  });
}
