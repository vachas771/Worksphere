import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthShell } from './auth-shell';

// A tiny host component plays the "parent" so we can test <ng-content>.
@Component({
  imports: [AuthShell],
  template: `<app-auth-shell heading="Hello there" subtitle="Sub"><p class="projected">Inner</p></app-auth-shell>`,
})
class HostComponent {}

describe('AuthShell', () => {
  it('renders the heading and projects its content', async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.rx-auth__heading')?.textContent).toContain('Hello there');
    expect(el.querySelector('.rx-auth__content .projected')).not.toBeNull();
  });
});