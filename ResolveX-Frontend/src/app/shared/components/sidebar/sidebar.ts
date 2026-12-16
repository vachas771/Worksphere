import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '../../../models/nav.model';
import { FocusTrapDirective } from '../../directives/focus-trap.directive';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, FocusTrapDirective],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  // Data flows DOWN through inputs...
  items = input.required<NavItem[]>();
  portalName = input.required<string>();
  open = input(false); // only matters below 992px

  // ...and events flow UP through outputs. output() is the function form of
  // @Output() + EventEmitter. The parent listens with (closeRequested)="...".
  closeRequested = output<void>();
  logoutClicked = output<void>();
}