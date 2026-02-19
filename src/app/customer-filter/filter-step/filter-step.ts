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
import { startWith } from 'rxjs';

import { EventDefinition, EventPropertyType } from '../../models/event-schema';
import { BrSelect, BrSelectItem } from '../../ui/br-select/br-select';
import { ConditionForm, StepForm, createConditionForm } from '../customer-filter.forms';
import { FilterConditionRow } from '../filter-condition-row/filter-condition-row';

@Component({
  selector: 'customer-filter-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, BrSelect, FilterConditionRow],
  templateUrl: './filter-step.html',
  styleUrl: './filter-step.scss',
})
export class FilterStep implements OnInit {
  readonly index = input.required<number>();
  readonly group = input.required<StepForm>();
  readonly eventOptions = input.required<readonly BrSelectItem[]>();
  readonly eventDefinition = input<EventDefinition | null>(null);

  readonly duplicate = output<void>();
  readonly remove = output<void>();

  readonly isEditingName = signal(false);
  readonly stepName = signal('');
  readonly eventType = signal<string | null>(null);
  readonly refineExpanded = signal(false);
  readonly primaryAttributeSelected = signal(false);

  readonly destroyRef = inject(DestroyRef);

  readonly attributeOptions = computed(() => {
    const def = this.eventDefinition();
    if (!def) return [];
    return def.properties.map((p) => ({ value: p.property, label: p.property }));
  });

  readonly attributeTypeMap = computed(() => {
    const def = this.eventDefinition();
    const map = new Map<string, EventPropertyType>();
    if (!def) return map;
    for (const prop of def.properties) map.set(prop.property, prop.type);
    return map;
  });

  readonly title = computed(() => {
    const name = this.stepName().trim();
    if (name) return name;
    const type = this.eventType();
    return type?.trim() ? type : 'Unnamed step';
  });

  ngOnInit(): void {
    this.stepName.set(this.group().controls.name.value);
    this.eventType.set(this.group().controls.eventType.value);
    this.refineExpanded.set(this.group().controls.conditions.length > 1);
    this.primaryAttributeSelected.set(!!this.group().controls.conditions.at(0)?.controls.attribute.value);

    this.group()
      .controls.name.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((next) => this.stepName.set(next));

    this.group()
      .controls.eventType.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((next) => {
        this.eventType.set(next);
        const conditions = this.group().controls.conditions;
        conditions.clear();
        this.refineExpanded.set(false);
        this.primaryAttributeSelected.set(false);
        if (!next) this.isEditingName.set(false);
      });

    this.group()
      .controls.conditions.valueChanges.pipe(
        startWith(this.group().controls.conditions.value),
      )
      .subscribe(() => this.onConditionsChanged());
  }

  startEditName(): void {
    this.isEditingName.set(true);
  }

  stopEditName(): void {
    this.isEditingName.set(false);
  }

  addCondition(): void {
    const conditions = this.group().controls.conditions;
    this.refineExpanded.set(false);
    conditions.clear();
    conditions.push(createConditionForm());
  }

  removeCondition(index: number): void {
    const conditions = this.group().controls.conditions;
    if (index === 0) {
      conditions.clear();
      this.refineExpanded.set(false);
      this.primaryAttributeSelected.set(false);
      return;
    }

    conditions.removeAt(index);
    if (conditions.length <= 1) this.refineExpanded.set(false);
  }

  showAddAttribute(): boolean {
    return !!this.group().controls.eventType.value && this.attributeOptions().length > 0;
  }

  attributeTypeFor(condition: ConditionForm): EventPropertyType | null {
    const attribute = condition.controls.attribute.value;
    if (!attribute) return null;
    return this.attributeTypeMap().get(attribute) ?? null;
  }

  onRefineMoreClick(): void {
    if (!this.primaryAttributeSelected()) return;

    const conditions = this.group().controls.conditions;
    if (!this.refineExpanded()) {
      this.refineExpanded.set(true);
      if (conditions.length < 2) conditions.push(createConditionForm());
      return;
    }

    const last = conditions.at(conditions.length - 1);
    if (last && !last.controls.attribute.value) return;
    conditions.push(createConditionForm());
  }

  private onConditionsChanged(): void {
    const conditions = this.group().controls.conditions;
    const primarySelected = !!conditions.at(0)?.controls.attribute.value;
    this.primaryAttributeSelected.set(primarySelected);

    if (!primarySelected) {
      while (conditions.length > 1) conditions.removeAt(conditions.length - 1);
      this.refineExpanded.set(false);
      return;
    }

    if (!this.refineExpanded()) {
      while (conditions.length > 1) conditions.removeAt(conditions.length - 1);
      return;
    }

    if (conditions.length < 2) conditions.push(createConditionForm());
  }

  andConditions(): readonly ConditionForm[] {
    const conditions = this.group().controls.conditions.controls;
    return conditions.length > 1 ? conditions.slice(1) : [];
  }
}
