import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';

const TRANSLATION_KEY = 'fulldisplay.constants.ill_caveat';
const CAVEAT_CLASS = 'solo-ill-caveat';
const CAVEAT_CONTENT_CLASS = 'solo-ill-caveat-content';

@Component({
  selector: 'solo-ill-caveat',
  standalone: true,
  template: '',
  styles: [':host { display: none; }'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IllCaveatComponent implements AfterViewInit, OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly translate = inject(TranslateService);
  private readonly sanitizer = inject(DomSanitizer);

  private illHost: HTMLElement | null = null;
  private observer?: MutationObserver;
  private translationSub?: Subscription;
  private caveatHtml = '';
  private rafHandle: number | null = null;
  private timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  private isSyncing = false;

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    this.illHost = this.elementRef.nativeElement.closest('nde-ill-request');
    if (!this.illHost) return;

    this.translationSub = this.translate.stream(TRANSLATION_KEY).subscribe({
      next: (value: unknown) => {
        this.caveatHtml = this.sanitizeTranslation(value);
        this.syncCaveat();
      },
      error: () => {
        this.caveatHtml = '';
        this.syncCaveat();
      }
    });

    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => {
        if (!this.isSyncing) {
          this.scheduleSync();
        }
      });
      // Scoped strictly to this nde-ill-request host; zero document.body observation.
      this.observer.observe(this.illHost, { childList: true, subtree: true });
    }
  }

  ngOnDestroy(): void {
    this.translationSub?.unsubscribe();
    this.translationSub = undefined;
    this.observer?.disconnect();
    this.observer = undefined;

    if (this.rafHandle !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }
    if (this.timeoutHandle !== null) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = null;
    }

    this.illHost?.querySelectorAll(`.${CAVEAT_CLASS}`).forEach(element => element.remove());
    this.illHost = null;
  }

  private sanitizeTranslation(value: unknown): string {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (!trimmed || trimmed === TRANSLATION_KEY) return '';
    return (this.sanitizer.sanitize(SecurityContext.HTML, trimmed) ?? '').trim();
  }

  private scheduleSync(): void {
    if (this.rafHandle !== null || this.timeoutHandle !== null) return;

    if (typeof requestAnimationFrame === 'function') {
      this.rafHandle = requestAnimationFrame(() => {
        this.rafHandle = null;
        this.syncCaveat();
      });
    } else {
      this.timeoutHandle = setTimeout(() => {
        this.timeoutHandle = null;
        this.syncCaveat();
      }, 0);
    }
  }

  private syncCaveat(): void {
    if (!this.illHost || this.isSyncing) return;
    this.isSyncing = true;

    try {
      const existing = this.illHost.querySelector<HTMLElement>(`.${CAVEAT_CLASS}`);
      const form = this.illHost.querySelector('form');

      if (!form || !this.caveatHtml) {
        existing?.remove();
        return;
      }

      const placement = this.findPlacement(this.illHost, form);
      if (!placement) {
        existing?.remove();
        return;
      }

      if (existing && placement.isPlaced(existing)) {
        const content = existing.querySelector<HTMLElement>(`.${CAVEAT_CONTENT_CLASS}`);
        if (content && existing.dataset['soloCaveatHtml'] !== this.caveatHtml) {
          content.innerHTML = this.caveatHtml;
          existing.dataset['soloCaveatHtml'] = this.caveatHtml;
        }
        return;
      }

      existing?.remove();
      placement.insert(this.createCaveatElement());
    } finally {
      this.isSyncing = false;
    }
  }

  private findPlacement(
    host: HTMLElement,
    form: Element
  ): { isPlaced: (el: HTMLElement) => boolean; insert: (el: HTMLElement) => void } | null {
    const title = host.querySelector<HTMLElement>('.request-title');
    const headerAnchor = title?.closest<HTMLElement>('.flex-row') ?? title;
    if (headerAnchor?.parentElement) {
      return {
        isPlaced: el => headerAnchor.nextElementSibling === el,
        insert: el => headerAnchor.insertAdjacentElement('afterend', el)
      };
    }

    const formAnchor = form.closest<HTMLElement>('.overflow-hidden') ?? (form as HTMLElement);
    if (formAnchor.parentElement) {
      return {
        isPlaced: el => formAnchor.previousElementSibling === el,
        insert: el => formAnchor.insertAdjacentElement('beforebegin', el)
      };
    }

    return null;
  }

  private createCaveatElement(): HTMLElement {
    const container = document.createElement('div');
    container.className = CAVEAT_CLASS;
    container.setAttribute('role', 'note');
    container.dataset['soloCaveatHtml'] = this.caveatHtml;

    const icon = document.createElement('span');
    icon.className = 'solo-ill-caveat-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = 'i';

    const content = document.createElement('div');
    content.className = CAVEAT_CONTENT_CLASS;
    content.innerHTML = this.caveatHtml;

    container.append(icon, content);
    return container;
  }
}
