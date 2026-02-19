import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  computed,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type BrSelectItem = Readonly<{
  value: string;
  label: string;
}>;

let nextId = 0;

@Component({
  selector: 'br-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: BrSelect,
      multi: true,
    },
  ],
  host: {
    class: 'br-select-host',
    '(keydown)': 'onHostKeydown($event)',
    '(focusout)': 'onHostFocusOut($event)',
  },
  templateUrl: './br-select.html',
  styleUrl: './br-select.scss',
})
export class BrSelect implements ControlValueAccessor {
  readonly id = `br-select-${++nextId}`;
  readonly label = input<string | null>(null);
  readonly placeholder = input('Select…');
  readonly items = input<readonly BrSelectItem[]>([]);
  readonly enableSearch = input(true);
  readonly searchPlaceholder = input('Filter…');
  readonly contextLabel = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);

  readonly #value = signal<string | null>(null);
  readonly value = this.#value.asReadonly();

  readonly isOpen = signal(false);
  readonly search = signal('');
  readonly activeIndex = signal(0);

  readonly filteredItems = computed(() => {
    const term = this.search().trim().toLowerCase();
    const items = this.items();
    if (!term) return items;
    return items.filter((item) => item.label.toLowerCase().includes(term));
  });

  readonly selectedItem = computed(() => {
    const current = this.value();
    if (current == null) return null;
    return this.items().find((i) => i.value === current) ?? null;
  });

  readonly listboxId = computed(() => `${this.id}-listbox`);
  readonly triggerId = computed(() => `${this.id}-trigger`);

  @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

  #isDisabled = false;
  #onChange: (value: string | null) => void = () => undefined;
  #onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.#value.set(value);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isDisabled = isDisabled;
    if (isDisabled) this.close();
  }

  toggle(): void {
    if (this.#isDisabled) return;
    if (this.isOpen()) this.close();
    else this.open();
  }

  open(): void {
    if (this.#isDisabled) return;
    if (this.isOpen()) return;
    this.isOpen.set(true);
    this.syncActiveIndex();
    queueMicrotask(() => this.searchInput?.nativeElement.focus());
  }

  close(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.search.set('');
    this.#onTouched();
  }

  select(value: string): void {
    if (this.#isDisabled) return;
    this.#value.set(value);
    this.#onChange(value);
    this.close();
  }

  clear(): void {
    if (this.#isDisabled) return;
    this.#value.set(null);
    this.#onChange(null);
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    this.activeIndex.set(0);
  }

  onHostKeydown(event: KeyboardEvent): void {
    if (this.#isDisabled) return;

    if (!this.isOpen()) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.open();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    const items = this.filteredItems();
    if (!items.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex.update((i) => Math.min(i + 1, items.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex.update((i) => Math.max(i - 1, 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const active = items[this.activeIndex()];
      if (active) this.select(active.value);
    }
  }

  onHostFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node)) {
      this.close();
      return;
    }
    if ((event.currentTarget as HTMLElement | null)?.contains(next)) return;
    this.close();
  }

  isDisabled(): boolean {
    return this.#isDisabled;
  }

  isActive(index: number): boolean {
    return this.activeIndex() === index;
  }

  private syncActiveIndex(): void {
    const items = this.filteredItems();
    const current = this.value();
    if (!items.length || current == null) {
      this.activeIndex.set(0);
      return;
    }
    const index = items.findIndex((i) => i.value === current);
    this.activeIndex.set(index >= 0 ? index : 0);
  }
}
