import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';

import { EventDefinition } from '../models/event-schema';
import { EventSchemaService } from '../services/event-schema.service';
import {
  CustomerFilterForm,
  StepForm,
  createConditionForm,
  createCustomerFilterForm,
  createStepForm,
} from './customer-filter.forms';
import { FilterStep } from './filter-step/filter-step';
import { ConditionOperator } from './filter-condition-row/filter-condition-row';

@Component({
  selector: 'customer-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, FilterStep],
  templateUrl: './customer-filter.html',
  styleUrl: './customer-filter.scss',
})
export class CustomerFilter {
  readonly #schema = inject(EventSchemaService);

  readonly form: CustomerFilterForm = createCustomerFilterForm();
  readonly applied = signal<string | null>(null);

  readonly #formValue = toSignal(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  readonly canApply = computed(() => {
    const steps = this.#formValue().steps ?? [];
    if (!steps.length) return false;
    return steps.every((s) => !!s.eventType);
  });

  schemaOptions() {
    return this.#schema.eventTypeOptions();
  }

  eventDefinitionFor(step: StepForm): EventDefinition | null {
    const type = step.controls.eventType.value;
    if (!type) return null;
    return this.#schema.eventMap().get(type) ?? null;
  }

  addStep(): void {
    this.form.controls.steps.push(createStepForm());
  }

  duplicateStep(index: number): void {
    const existing = this.form.controls.steps.at(index);
    if (!existing) return;

    const clone = createStepForm();
    clone.controls.name.setValue(existing.controls.name.value);
    clone.controls.eventType.setValue(existing.controls.eventType.value);

    for (const condition of existing.controls.conditions.controls) {
      const next = createConditionForm();
      next.controls.attribute.setValue(condition.controls.attribute.value);
      next.controls.operator.setValue(condition.controls.operator.value);
      next.controls.value.setValue(condition.controls.value.value);
      next.controls.valueTo.setValue(condition.controls.valueTo.value);
      clone.controls.conditions.push(next);
    }

    this.form.controls.steps.insert(index + 1, clone);
  }

  removeStep(index: number): void {
    const steps = this.form.controls.steps;
    if (steps.length <= 1) {
      this.discardFilters();
      return;
    }
    steps.removeAt(index);
  }

  discardFilters(): void {
    this.applied.set(null);
    this.form.controls.steps.clear();
    this.form.controls.steps.push(createStepForm());
  }

  applyFilters(): void {
    const model = this.buildAppliedModel();
    console.log('[CustomerFilter] Apply filters', model);
    this.applied.set(JSON.stringify(model, null, 2));
  }

  private buildAppliedModel(): Readonly<{
    steps: readonly Readonly<{
      label: string;
      eventType: string;
      conditions: readonly Readonly<
        | { attribute: string; operator: Exclude<ConditionOperator, 'between'>; value: string | number }
        | {
            attribute: string;
            operator: 'between';
            from: string | number;
            to: string | number;
          }
      >[];
    }>[];
  }> {
    const steps = this.form.controls.steps.controls
      .map((step) => {
        const eventType = step.controls.eventType.value?.trim() ?? '';
        if (!eventType) return null;

        const name = step.controls.name.value.trim();
        const label = name || eventType || 'Unnamed step';

        const conditions = step.controls.conditions.controls
          .map((c) => {
            const attribute = c.controls.attribute.value?.trim() ?? '';
            if (!attribute) return null;

            const operator = c.controls.operator.value;

            const parseMaybeNumber = (value: string): string | number => {
              const trimmed = value.trim();
              if (!trimmed) return '';
              const asNumber = Number(trimmed);
              return Number.isFinite(asNumber) ? asNumber : trimmed;
            };

            if (operator === 'between') {
              return {
                attribute,
                operator,
                from: parseMaybeNumber(c.controls.value.value),
                to: parseMaybeNumber(c.controls.valueTo.value),
              } as const;
            }

            return {
              attribute,
              operator,
              value: parseMaybeNumber(c.controls.value.value),
            } as const;
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        return { label, eventType, conditions } as const;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { steps } as const;
  }
}
