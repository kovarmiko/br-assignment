import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';

import { EventPropertyType } from '../../models/event-schema';
import { BrSelect, BrSelectItem } from '../../ui/br-select/br-select';
import { ConditionForm } from '../customer-filter.forms';

export type ConditionOperator = 'equals' | 'contains' | 'gt' | 'lt' | 'between';
type OperatorOption = Readonly<{ value: ConditionOperator; label: string }>;

let nextId = 0;

@Component({
  selector: 'customer-filter-condition-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, BrSelect],
  templateUrl: './filter-condition-row.html',
  styleUrl: './filter-condition-row.scss',
})
export class FilterConditionRow implements OnInit {
  readonly id = `cond-row-${++nextId}`;
  readonly showAnd = input(false);
  readonly showRemove = input(true);
  readonly inline = input(false);
  readonly contextLabel = input<string | null>(null);
  readonly attributeType = input<EventPropertyType | null>(null);
  readonly attributeOptions = input<readonly BrSelectItem[]>([]);

  readonly group = input.required<ConditionForm>();

  readonly remove = output<void>();

  readonly #destroyRef = inject(DestroyRef);
  readonly operator = signal<ConditionOperator>('equals');

  readonly operatorMenuOpen = signal(false);
  readonly operatorTab = signal<EventPropertyType>('string');

  readonly operatorListboxId = computed(() => `${this.id}-op-listbox`);

  readonly operatorOptions = computed((): readonly OperatorOption[] => {
    const type = this.operatorTab();
    if (type === 'number') {
      return [
        { value: 'equals', label: 'equals' },
        { value: 'between', label: 'in between' },
        { value: 'lt', label: 'less than' },
        { value: 'gt', label: 'greater than' },
      ];
    }
    return [
      { value: 'equals', label: 'equals' },
      { value: 'contains', label: 'contains' },
    ];
  });

  readonly operatorLabel = computed(() => {
    const op = this.operator();
    return (
      this.operatorOptions().find((i) => i.value === op)?.label ??
      {
        equals: 'equals',
        contains: 'contains',
        between: 'in between',
        lt: 'less than',
        gt: 'greater than',
      }[op]
    );
  });

  ngOnInit(): void {
    this.operator.set(this.group().controls.operator.value);

    this.group()
      .controls.operator.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((next) => {
        this.operator.set(next);
        this.syncValueControlsForOperator(next);
      });

    this.group()
      .controls.attribute.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((next) => {
        if (next) return;
        this.operator.set('equals');
        this.group().controls.operator.setValue('equals', { emitEvent: false });
        this.group().controls.value.setValue('', { emitEvent: false });
        this.group().controls.valueTo.setValue('', { emitEvent: false });
      });
  }

  inputType(): 'text' | 'number' {
    const op = this.operator();
    if (op === 'between' || op === 'gt' || op === 'lt') return 'number';
    return this.effectiveValueType() === 'number' ? 'number' : 'text';
  }

  isBetween(): boolean {
    return this.operator() === 'between';
  }

  valuePlaceholder(): string {
    const op = this.operator();
    if (op === 'contains') return 'Select a value';
    if (op === 'between') return '0';
    return this.effectiveValueType() === 'number' ? '0' : '';
  }

  effectiveValueType(): EventPropertyType {
    const op = this.operator();
    if (op === 'between' || op === 'gt' || op === 'lt') return 'number';
    if (op === 'contains') return 'string';
    return this.attributeType() ?? this.operatorTab();
  }

  toggleOperatorMenu(): void {
    if (this.operatorMenuOpen()) this.closeOperatorMenu();
    else this.openOperatorMenu();
  }

  openOperatorMenu(): void {
    if (this.operatorMenuOpen()) return;
    const op = this.operator();
    const defaultTab: EventPropertyType =
      op === 'between' || op === 'gt' || op === 'lt' ? 'number' : (this.attributeType() ?? 'string');
    this.operatorTab.set(defaultTab);
    this.operatorMenuOpen.set(true);
  }

  closeOperatorMenu(): void {
    this.operatorMenuOpen.set(false);
  }

  onOperatorKeydown(event: KeyboardEvent): void {
    if (!this.operatorMenuOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeOperatorMenu();
    }
  }

  onOperatorFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node)) {
      this.closeOperatorMenu();
      return;
    }
    if ((event.currentTarget as HTMLElement | null)?.contains(next)) return;
    this.closeOperatorMenu();
  }

  setOperatorTab(tab: EventPropertyType): void {
    this.operatorTab.set(tab);

    const current = this.group().controls.operator.value;
    if (tab === 'string' && (current === 'between' || current === 'gt' || current === 'lt')) {
      this.group().controls.operator.setValue('equals');
    }
    if (tab === 'number' && current === 'contains') {
      this.group().controls.operator.setValue('equals');
    }
  }

  selectOperator(op: ConditionOperator): void {
    this.group().controls.operator.setValue(op);
    this.closeOperatorMenu();
  }

  private syncValueControlsForOperator(op: ConditionOperator): void {
    if (op === 'between') {
      if (!this.group().controls.value.value) {
        this.group().controls.value.setValue('0', { emitEvent: false });
      }
      if (!this.group().controls.valueTo.value) {
        this.group().controls.valueTo.setValue('0', { emitEvent: false });
      }
      return;
    }

    if (this.group().controls.valueTo.value) {
      this.group().controls.valueTo.setValue('', { emitEvent: false });
    }
  }
}
