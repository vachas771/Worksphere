import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ARTICLES, KnowledgeBase } from './knowledge-base';

describe('KnowledgeBase', () => {
  const render = () => {
    const fixture = TestBed.createComponent(KnowledgeBase);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const search = (value: string) => {
      const input = el.querySelector('#kb-search') as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { el, search, articles: () => el.querySelectorAll('details') };
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [KnowledgeBase], providers: [provideRouter([])] }).compileComponents();
  });

  it('turns the help topics into articles, leaving out the small talk', () => {
    expect(ARTICLES.length).toBe(10);
    expect(ARTICLES.some((a) => a.title.toLowerCase().includes('hello'))).toBe(false);
  });

  it('lists every article and says how many', () => {
    const { el, articles } = render();
    expect(articles().length).toBe(10);
    expect(el.querySelector('[role="status"]')?.textContent).toContain('10 articles');
  });

  it('filters by title or content, ignoring case', () => {
    const { el, search, articles } = render();
    search('VPN');
    expect(articles().length).toBeGreaterThan(0);
    expect(articles().length).toBeLessThan(10);
    expect(articles()[0].querySelector('summary')?.textContent).toContain('VPN');

    search('toner'); // appears only inside the printer article's text
    expect(articles().length).toBe(1);
    expect(el.querySelector('[role="status"]')?.textContent).toContain('1 article');
  });

  it('explains when nothing matches', () => {
    const { el, search, articles } = render();
    search('zzzz');
    expect(articles().length).toBe(0);
    expect(el.textContent).toContain('No articles match "zzzz".');
  });

  it('shows article text as plain text', () => {
    const { articles } = render();
    expect(articles()[0].querySelector('.rx-prose')?.querySelector('b, script')).toBeNull();
  });
});