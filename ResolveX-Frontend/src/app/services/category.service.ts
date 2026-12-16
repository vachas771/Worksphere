import { Injectable, inject } from '@angular/core';
import { map, Observable, timer } from 'rxjs';
import { MOCK_LATENCY_MS } from '../mock-data/mock-latency';
import { CATEGORY_ICONS, CategoryInput, CategoryRow } from '../models/admin.model';
import { isCategoryActive, TicketCategory } from '../models/ticket.model';
import { isDepartmentActive, User } from '../models/user.model';
import { canDeactivateCategory, canManageConfig, canRequireApproval } from '../shared/utils/config-rules';
import { CategoryStore } from './category-store';
import { DepartmentStore } from './department-store';
import { TicketService } from './ticket.service';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly store = inject(CategoryStore);
  private readonly departments = inject(DepartmentStore);
  private readonly tickets = inject(TicketService);
  private readonly latency = inject(MOCK_LATENCY_MS);

  // Every category (active or not), with how many tickets were raised in it.
  getRows(): Observable<CategoryRow[]> {
    return this.tickets
      .getCategories()
      .pipe(map((list) => list.map((c) => ({ ...c, ticketCount: this.tickets.countInCategory(c.id) }))));
  }

  createCategory(input: CategoryInput, actor: User): Observable<TicketCategory> {
    return timer(this.latency).pipe(
      map(() => {
        this.requireAdmin(actor);
        return this.store.add({ ...this.clean(input, null), active: true });
      }),
    );
  }

  updateCategory(id: number, input: CategoryInput, actor: User): Observable<TicketCategory> {
    return timer(this.latency).pipe(
      map(() => {
        this.requireAdmin(actor);
        const existing = this.store.findById(id);
        if (!existing) throw new Error('Category not found.');
        return this.store.update(id, this.clean(input, existing));
      }),
    );
  }

  setActive(id: number, active: boolean, actor: User): Observable<TicketCategory> {
    return timer(this.latency).pipe(
      map(() => {
        this.requireAdmin(actor);
        const category = this.store.findById(id);
        if (!category) throw new Error('Category not found.');

        if (!active && isCategoryActive(category)) {
          const verdict = canDeactivateCategory(this.store.countActiveInTeam(category.team));
          if (!verdict.allowed) throw new Error(verdict.reason);
        }
        return this.store.update(id, { active });
      }),
    );
  }

  private requireAdmin(actor: User): void {
    const verdict = canManageConfig(actor);
    if (!verdict.allowed) throw new Error(verdict.reason);
  }

  private clean(input: CategoryInput, existing: TicketCategory | null): CategoryInput {
    const name = input.name.trim();
    if (name.length < 2 || name.length > 40) throw new Error('Category name must be 2 to 40 characters.');

    const clash = this.store.findByName(name);
    if (clash && clash.id !== existing?.id) throw new Error('A category with this name already exists.');

    if (!CATEGORY_ICONS.some((icon) => icon.value === input.icon)) throw new Error('Please choose an icon.');
    if (input.team !== 'it' && input.team !== 'hr') throw new Error('Please choose a team.');

    // A deactivated department can't be newly chosen, but a category may keep the one it has.
    const department = this.departments.findByName(input.department);
    if (!department || (!isDepartmentActive(department) && department.name !== existing?.department)) {
      throw new Error('Please choose a valid department.');
    }

    if (input.requiresApproval && !canRequireApproval(input.team)) {
      throw new Error('Only HR and Administration categories can require approval.');
    }
    if (existing && existing.team !== input.team && this.tickets.countInCategory(existing.id) > 0) {
      throw new Error('This category already has tickets, so its team cannot be changed.');
    }

    return { name, icon: input.icon, team: input.team, department: department.name, requiresApproval: input.requiresApproval };
  }
}