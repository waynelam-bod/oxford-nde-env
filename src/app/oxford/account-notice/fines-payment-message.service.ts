import { Inject, Injectable, OnDestroy } from '@angular/core';
import { EventType, Router } from '@angular/router';
import { Subscription, filter, startWith } from 'rxjs';
import { SHELL_ROUTER } from '../../injection-tokens';

const MESSAGE_CLASS = 'solo-fines-payment-message';

@Injectable({ providedIn: 'root' })
export class FinesPaymentMessageService implements OnDestroy {
  private observer?: MutationObserver;
  private observedTarget?: Node;
  private subscription?: Subscription;

  constructor(@Inject(SHELL_ROUTER) private readonly router: Router) {}

  init(): void {
    if (typeof document === 'undefined' || this.subscription) return;

    this.subscription = this.router.events.pipe(
      filter(event => event.type === EventType.NavigationEnd),
      startWith(null)
    ).subscribe(() => this.observeFinesRoute());
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
    this.observer?.disconnect();
    this.observer = undefined;
    this.observedTarget = undefined;
    if (typeof document !== 'undefined') {
      document.querySelectorAll(`.${MESSAGE_CLASS}`).forEach(message => message.remove());
    }
  }

  private observeFinesRoute(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    this.observedTarget = undefined;

    const isFinesRoute = /\/account\/fines\/?$/.test(window.location.pathname);
    if (!isFinesRoute) {
      document.querySelectorAll(`.${MESSAGE_CLASS}`).forEach(message => message.remove());
      return;
    }

    this.updateMessage();
    const target = document.querySelector('nde-fines') ?? document.body;
    if (!target || typeof MutationObserver === 'undefined') return;

    this.observe(target);
  }

  private observe(target: Node): void {
    if (this.observedTarget === target) return;
    this.observer?.disconnect();
    this.observedTarget = target;
    this.observer = new MutationObserver(() => {
      this.updateMessage();
      const finesPage = document.querySelector('nde-fines');
      if (finesPage && this.observedTarget !== finesPage) this.observe(finesPage);
    });
    this.observer.observe(target, { childList: true, subtree: true });
  }

  private updateMessage(): void {
    if (typeof document === 'undefined') return;

    const finesPage = document.querySelector('nde-fines');
    const isFinesRoute = /\/account\/fines\/?$/.test(window.location.pathname);
    const results = isFinesRoute ? finesPage?.querySelector('nde-account-section-results') : null;
    const existing = document.querySelector<HTMLElement>(`.${MESSAGE_CLASS}`);

    if (!results?.parentElement) {
      existing?.remove();
      return;
    }
    if (existing && results.nextElementSibling === existing) return;

    existing?.remove();
    results.insertAdjacentElement('afterend', this.createMessage());
  }

  private createMessage(): HTMLElement {
    const message = document.createElement('div');
    message.className = MESSAGE_CLASS;
    message.setAttribute('role', 'note');

    const icon = document.createElement('span');
    icon.className = 'solo-fines-payment-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = 'i';

    const text = document.createElement('div');
    const firstLine = document.createElement('p');
    firstLine.textContent = 'If you have a fine or lost book charge from one of the Bodleian Libraries please refer to your emailed invoice for how to pay this.';
    const secondLine = document.createElement('p');
    secondLine.textContent = 'If you owe money to your college library or other library please contact them for how to pay.';
    text.append(firstLine, secondLine);
    message.append(icon, text);
    return message;
  }
}
