import { FormArray, FormControl, FormGroup } from '@angular/forms';

import { ConditionOperator } from './filter-condition-row/filter-condition-row';

export type ConditionForm = FormGroup<{
  attribute: FormControl<string | null>;
  operator: FormControl<ConditionOperator>;
  value: FormControl<string>;
  valueTo: FormControl<string>;
}>;

export type StepForm = FormGroup<{
  name: FormControl<string>;
  eventType: FormControl<string | null>;
  conditions: FormArray<ConditionForm>;
}>;

export type CustomerFilterForm = FormGroup<{
  steps: FormArray<StepForm>;
}>;

export function createConditionForm(): ConditionForm {
  return new FormGroup({
    attribute: new FormControl<string | null>(null),
    operator: new FormControl<ConditionOperator>('equals', { nonNullable: true }),
    value: new FormControl<string>('', { nonNullable: true }),
    valueTo: new FormControl<string>('', { nonNullable: true }),
  });
}

export function createStepForm(): StepForm {
  return new FormGroup({
    name: new FormControl<string>('', { nonNullable: true }),
    eventType: new FormControl<string | null>(null),
    conditions: new FormArray<ConditionForm>([]),
  });
}

export function createCustomerFilterForm(): CustomerFilterForm {
  return new FormGroup({
    steps: new FormArray<StepForm>([createStepForm()]),
  });
}
