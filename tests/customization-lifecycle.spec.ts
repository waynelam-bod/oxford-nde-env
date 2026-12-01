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
