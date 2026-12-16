import { Injectable } from '@angular/core';
import { MOCK_TICKET_CATEGORIES } from '../mock-data/mock-ticket-categories';
import { isCategoryActive, TicketCategory } from '../models/ticket.model';

export type NewCategory = Omit<TicketCategory, 'id'>;

@Injectable({ providedIn: 'root' })
export class CategoryStore {
  private readonly items: TicketCategory[] = MOCK_TICKET_CATEGORIES.map((c) => ({ ...c, active: c.active ?? true }));
  private nextId = 100; // clear of the mock ids (1 to 10)

  all(): TicketCategory[] {
    return this.items.map((c) => ({ ...c }));
  }

  findById(id: number): TicketCategory | undefined {
    const found = this.items.find((c) => c.id === id);
    return found ? { ...found } : undefined;
  }

  findByName(name: string): TicketCategory | undefined {
    const key = name.trim().toLowerCase();
    const found = this.items.find((c) => c.name.toLowerCase() === key);
    return found ? { ...found } : undefined;
  }

  add(category: NewCategory): TicketCategory {
    const created: TicketCategory = { ...category, id: this.nextId++, active: category.active ?? true };
    this.items.push(created);
    return { ...created };
  }

  update(id: number, change: Partial<NewCategory>): TicketCategory {
    const index = this.items.findIndex((c) => c.id === id);
    if (index < 0) throw new Error('Category not found.');
    this.items[index] = { ...this.items[index], ...change };
    return { ...this.items[index] };
  }

  // Which category ids belong to a team? (Every category, active or not.)
  idsOf(team: 'it' | 'hr'): Set<number> {
    return new Set(this.items.filter((c) => c.team === team).map((c) => c.id));
  }

  countActiveInTeam(team: 'it' | 'hr'): number {
    return this.items.filter((c) => c.team === team && isCategoryActive(c)).length;
  }

  countActiveIn(department: string): number {
    return this.items.filter((c) => c.department === department && isCategoryActive(c)).length;
  }

  // Categories store their department as a NAME, so a rename must be copied over.
  renameDepartment(oldName: string, newName: string): void {
    this.items.forEach((c, i) => {
      if (c.department === oldName) this.items[i] = { ...c, department: newName };
    });
  }
}