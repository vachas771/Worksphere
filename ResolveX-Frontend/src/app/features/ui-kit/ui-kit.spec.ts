import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { mockApiProviders } from '../../testing/test-utils';
import { UiKit } from './ui-kit';

describe('UiKit', () => {
  let fixture: ComponentFixture<UiKit>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UiKit],
      providers: [provideRouter([]), ...mockApiProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(UiKit);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('renders one badge per ticket status', () => {
    expect(el.querySelectorAll('app-status-badge').length).toBe(8);
  });

  it('increments the click counter when the header action fires', () => {
    expect(fixture.componentInstance.clicks()).toBe(0);
    fixture.componentInstance.onAction();
    expect(fixture.componentInstance.clicks()).toBe(1);
  });
});