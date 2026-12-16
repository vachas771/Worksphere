import { Injectable } from '@angular/core';
import { MOCK_DEPARTMENTS } from '../mock-data/mock-departments';
import { Department } from '../models/user.model';

export type NewDepartment = Omit<Department, 'id'>; // "a Department without its id": the store assigns it

// Copies the object AND its email array, so callers can never change the store by accident.
const copyOf = (d: Department): Department => ({ ...d, notificationEmails: [...(d.notificationEmails ?? [])] });

@Injectable({ providedIn: 'root' })
export class DepartmentStore {
  private readonly items: Department[] = MOCK_DEPARTMENTS.map((d) => copyOf({ ...d, active: d.active ?? true }));
  private nextId = 100; // clear of the mock ids (1 to 8)

  all(): Department[] {
    return this.items.map(copyOf);
  }

  findById(id: number): Department | undefined {
    const found = this.items.find((d) => d.id === id);
    return found ? copyOf(found) : undefined;
  }

  // Case-insensitive, so "finance" finds "Finance".
  findByName(name: string): Department | undefined {
    const key = name.trim().toLowerCase();
    const found = this.items.find((d) => d.name.toLowerCase() === key);
    return found ? copyOf(found) : undefined;
  }

  add(department: NewDepartment): Department {
    const created = copyOf({ ...department, id: this.nextId++, active: department.active ?? true });
    this.items.push(created);
    return copyOf(created);
  }

  update(id: number, change: Partial<NewDepartment>): Department {
    const index = this.items.findIndex((d) => d.id === id);
    if (index < 0) throw new Error('Department not found.');
    this.items[index] = copyOf({ ...this.items[index], ...change });
    return copyOf(this.items[index]);
  }
}