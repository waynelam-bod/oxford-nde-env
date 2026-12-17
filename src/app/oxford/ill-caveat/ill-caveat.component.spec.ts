import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { Subject } from 'rxjs';
import { IllCaveatComponent } from './ill-caveat.component';

describe('IllCaveatComponent', () => {
  let translations: Subject<unknown>;
  let illHost: HTMLElement | null;

  beforeEach(() => {
    translations = new Subject<unknown>();
    illHost = null;

    TestBed.configureTestingModule({
      imports: [IllCaveatComponent],
      providers: [
        { provide: TranslateService, useValue: { stream: () => translations } }
      ]
    });
  });

  afterEach(() => {
    illHost?.remove();
    document.querySelectorAll('.solo-ill-caveat').forEach(element => element.remove());
  });

  function mountInsideIllHost(withForm = true, withTitle = true) {
    illHost = document.createElement('nde-ill-request');
    const container = document.createElement('div');
    container.className = 'request-form-container';

    if (withTitle) {
      const headerRow = document.createElement('div');
      headerRow.className = 'flex-row flex-layout-space-between-center';
      const title = document.createElement('h2');
      title.className = 'request-title';
      title.textContent = 'Request an item from other libraries, beyond Oxford';
      headerRow.appendChild(title);
      container.appendChild(headerRow);
    }

    if (withForm) {
      const formWrapper = document.createElement('div');
      formWrapper.className = 'overflow-hidden';
      formWrapper.appendChild(document.createElement('form'));
      container.appendChild(formWrapper);
    }

    illHost.appendChild(container);
    document.body.appendChild(illHost);

    const fixture = TestBed.createComponent(IllCaveatComponent);
    illHost.prepend(fixture.nativeElement);
    fixture.detectChanges();
    return fixture;
  }

  it('inserts sanitized HTML caveat under the title when nde-ill-request and form exist', () => {
    const fixture = mountInsideIllHost(true, true);

    translations.next('<p>Important <strong>ILL</strong> notice <img src="x" onerror="alert(1)"></p>');

    const caveat = illHost?.querySelector('.solo-ill-caveat');
    expect(caveat).not.toBeNull();
    expect(caveat?.getAttribute('role')).toBe('note');
    expect(illHost?.querySelector('.flex-row')?.nextElementSibling).toBe(caveat ?? null);
    expect(caveat?.querySelector('strong')?.textContent).toBe('ILL');
    expect(caveat?.querySelector('img')?.hasAttribute('onerror')).toBeFalse();

    fixture.destroy();
    expect(illHost?.querySelector('.solo-ill-caveat')).toBeNull();
  });

  it('does not render when form is missing inside nde-ill-request', () => {
    const fixture = mountInsideIllHost(false, true);

    translations.next('<p>Important ILL notice</p>');

    expect(illHost?.querySelector('.solo-ill-caveat')).toBeNull();
    fixture.destroy();
  });

  it('ignores unresolved translation keys and empty strings', () => {
    const fixture = mountInsideIllHost(true, true);

    translations.next('fulldisplay.constants.ill_caveat');
    expect(illHost?.querySelector('.solo-ill-caveat')).toBeNull();

    translations.next('   ');
    expect(illHost?.querySelector('.solo-ill-caveat')).toBeNull();
    fixture.destroy();
  });

  it('mounts caveat when form appears dynamically inside nde-ill-request', async () => {
    const fixture = mountInsideIllHost(false, false);
    translations.next('<p>Dynamic ILL caveat</p>');
    expect(illHost?.querySelector('.solo-ill-caveat')).toBeNull();

    const formWrapper = document.createElement('div');
    formWrapper.className = 'overflow-hidden';
    formWrapper.appendChild(document.createElement('form'));
    illHost?.querySelector('.request-form-container')?.appendChild(formWrapper);

    await new Promise(resolve => setTimeout(resolve, 40));

    const caveat = illHost?.querySelector('.solo-ill-caveat');
    expect(caveat).not.toBeNull();
    expect(formWrapper.previousElementSibling).toBe(caveat ?? null);
    expect(caveat?.textContent).toContain('Dynamic ILL caveat');

    fixture.destroy();
  });
});
