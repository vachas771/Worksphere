// One entry in a sidebar menu.
export interface NavItem {
  label: string;
  icon: string;  // a Bootstrap Icons class, e.g. 'bi-speedometer2'
  route: string; // absolute path, e.g. '/employee/dashboard'
}