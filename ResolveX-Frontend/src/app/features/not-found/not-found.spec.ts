import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { mockApiProviders } from '../../testing/test-utils';
import { NotFound } from './not-found';

describe('NotFound', () => {
  it('sends a signed-out visitor to the login page', async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [NotFound],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    const fixture = TestBed.createComponent(NotFound);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/login');
  });
});