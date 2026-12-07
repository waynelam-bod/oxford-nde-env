import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { 
  PickupLocationConfig, 
  parseBlacklistConfig, 
  parseLabelRulesConfig, 
  transformAlmaRequestLocations,
  DEFAULT_KEY_SUFFIX_PREFIXES 
} from '../oxford/pickup-location/pickup-location-config';

// Patches XMLHttpRequest to intercept AlmaRequest and AlmaItemRequest responses.
// Applies pickup location customization (blacklist & label rules) to XHR response getters.
// Subscribes to translation changes to pick up config updates at runtime.
@Injectable({ providedIn: 'root' })
export class NetworkInterceptorService {
  private initialized = false;
  private config: PickupLocationConfig = {
    blacklist: [],
    labelRules: {},
    textToRemove: [],
    keySuffixPrefixes: DEFAULT_KEY_SUFFIX_PREFIXES,
    keyPrefixOverrides: {},
  };

  constructor(private translate: TranslateService) {}

  init(): void {
    if (this.initialized || typeof window === 'undefined') {
      return;
    }
    this.initialized = true;

    // Subscribe to blacklist changes (not just once)
    // Allows runtime updates of blacklisted locations
    this.translate.get('fulldisplay.constants.request_blacklist').subscribe(value => {
      this.config.blacklist = parseBlacklistConfig(value);
    });

    // Subscribe to label rules changes (not just once)
    // Allows runtime updates of label transformations
    this.translate.get('fulldisplay.constants.request_label_rules').subscribe(value => {
      const parsed = parseLabelRulesConfig(value);
      this.config = { ...this.config, ...parsed };
    });

    this.patchXhr();
  }

  private patchXhr(): void {
    const xhrProto = XMLHttpRequest.prototype;
    const originalOpen = xhrProto.open;
    const self = this;

    xhrProto.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: any[]) {
      const resolvedUrl = typeof url === 'string' ? url : url.toString();

      // Check if this is an AlmaRequest or AlmaItemRequest
      if (self.isAlmaRequestUrl(resolvedUrl)) {
        // Store original response getters
        const originalResponseDescriptor = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'response');
        const originalResponseTextDescriptor = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'responseText');

        // Define custom getters that transform the response
        Object.defineProperty(this, 'response', {
          get: function (this: XMLHttpRequest) {
            const originalResponse = originalResponseDescriptor?.get?.call(this);
            if (typeof originalResponse === 'string' && this.readyState === 4) {
              try {
                const json = JSON.parse(originalResponse);
                return self.transformResponse(json);
              } catch {
                return originalResponse;
              }
            }
            return originalResponse;
          },
          configurable: true,
        });

        Object.defineProperty(this, 'responseText', {
          get: function (this: XMLHttpRequest) {
            const originalResponse = originalResponseTextDescriptor?.get?.call(this);
            if (typeof originalResponse === 'string' && this.readyState === 4) {
              try {
                const json = JSON.parse(originalResponse);
                const transformed = self.transformResponse(json);
                return typeof transformed === 'string' ? transformed : JSON.stringify(transformed);
              } catch {
                return originalResponse;
              }
            }
            return originalResponse;
          },
          configurable: true,
        });
      }

      return (originalOpen as any).call(this, method, url, ...rest);
    };
  }

  private isAlmaRequestUrl(url: string): boolean {
    return /\/ILSServices\/(titleServices|itemServices)\/[^/?#]+(?:\/[^/?#]+)*\/(AlmaRequest|AlmaItemRequest)(?:[?#]|$)/.test(url);
  }

  private transformResponse(json: any): any {
    return transformAlmaRequestLocations(json, this.config);
  }
}

