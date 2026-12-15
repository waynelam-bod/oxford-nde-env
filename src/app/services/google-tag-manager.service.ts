import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';

const GTM_CONTAINER_ID = 'GTM-5955V2S';
const GTM_SCRIPT_URL = 'https://www.googletagmanager.com/gtm.js';

@Injectable({ providedIn: 'root' })
export class GoogleTagManagerService {
  constructor(@Inject(DOCUMENT) private readonly document: Document) {}

  init(): void {
    const alreadyLoaded = Array.from(this.document.querySelectorAll<HTMLScriptElement>('script[src]'))
      .some(script => {
        if (!script.src.startsWith(`${GTM_SCRIPT_URL}?`)) return false;
        const url = new URL(script.src);
        return `${url.origin}${url.pathname}` === GTM_SCRIPT_URL &&
          url.searchParams.get('id') === GTM_CONTAINER_ID;
      });
    if (alreadyLoaded) return;

    const window = this.document.defaultView as (Window & { dataLayer?: unknown[] }) | null;
    if (!window) {
      throw new Error('Google Tag Manager requires a browser window');
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

    const script = this.document.createElement('script');
    script.async = true;
    script.src = `${GTM_SCRIPT_URL}?id=${GTM_CONTAINER_ID}`;
    script.addEventListener('error', () => {
      console.error(`Failed to load Google Tag Manager container ${GTM_CONTAINER_ID}`);
    });
    this.document.head.appendChild(script);
  }
}
