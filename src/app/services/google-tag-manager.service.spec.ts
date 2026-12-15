import { GoogleTagManagerService } from './google-tag-manager.service';

describe('GoogleTagManagerService', () => {
  const browser = window as Window & { dataLayer?: unknown[] };
  let originalDataLayer: unknown[] | undefined;
  let scripts: HTMLScriptElement[];

  beforeEach(() => {
    originalDataLayer = browser.dataLayer;
    browser.dataLayer = [];
    scripts = [];
    const appendChild = document.head.appendChild.bind(document.head);
    spyOn(document.head, 'appendChild').and.callFake(node => {
      if (node instanceof HTMLScriptElement) {
        node.type = 'application/json';
        scripts.push(node);
      }
      return appendChild(node);
    });
  });

  afterEach(() => {
    scripts.forEach(script => script.remove());
    browser.dataLayer = originalDataLayer;
  });

  it('initializes the existing data layer and loads the container once across service instances', () => {
    const existingEvent = { event: 'existing' };
    browser.dataLayer?.push(existingEvent);

    new GoogleTagManagerService(document).init();
    new GoogleTagManagerService(document).init();

    expect(scripts.length).toBe(1);
    expect(scripts[0].src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-5955V2S');
    expect(scripts[0].async).toBeTrue();
    expect(browser.dataLayer?.length).toBe(2);
    expect(browser.dataLayer?.[0]).toBe(existingEvent);
    expect(browser.dataLayer?.[1]).toEqual(jasmine.objectContaining({
      'gtm.start': jasmine.any(Number),
      event: 'gtm.js'
    }));
  });

  it('does not initialize the container again when the host already loaded it', () => {
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtm.js?l=dataLayer&id=GTM-5955V2S';
    document.head.appendChild(script);

    new GoogleTagManagerService(document).init();

    expect(scripts.length).toBe(1);
    expect(browser.dataLayer).toEqual([]);
  });

  it('still loads the container when the host has unrelated or empty scripts', () => {
    const emptyScript = document.createElement('script');
    emptyScript.setAttribute('src', '');
    document.head.appendChild(emptyScript);
    const otherContainer = document.createElement('script');
    otherContainer.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-OTHER';
    document.head.appendChild(otherContainer);

    new GoogleTagManagerService(document).init();

    expect(scripts.length).toBe(3);
    expect(scripts[2].src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-5955V2S');
  });

  it('reports a script load failure', () => {
    const log = spyOn(console, 'error');
    new GoogleTagManagerService(document).init();

    scripts[0].dispatchEvent(new Event('error'));

    expect(log).toHaveBeenCalledWith('Failed to load Google Tag Manager container GTM-5955V2S');
  });
});
