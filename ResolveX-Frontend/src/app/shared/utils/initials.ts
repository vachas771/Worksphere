// "Aarav Sharma" -> "AS". The Navbar has its own copy of this idea; you can
// refactor it to use this helper in Phase 15.
export function initialsOf(name: string): string {
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  return letters || '?';
}