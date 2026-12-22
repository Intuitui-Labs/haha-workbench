/**
 * Central UI Command Registry — single definition powering the Hamburger Menu,
 * toolbar shortcuts, and future Command Palette. Zero scattered inline action wiring.
 */

export type CommandGroup = 'Workspace' | 'Appearance' | 'View' | 'Portal';

export interface UiCommand {
  id: string;
  label: string;
  description?: string;
  group: CommandGroup;
  shortcut?: string;
  run: () => void;
}
