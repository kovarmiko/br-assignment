import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, shareReplay } from 'rxjs';

import { EventDefinition, EventSchemaResponse } from '../models/event-schema';

const EVENTS_SCHEMA_URL = 'https://br-fe-assignment.github.io/customer-events/events.json';

@Injectable({ providedIn: 'root' })
export class EventSchemaService {
  readonly #http = inject(HttpClient);

  readonly #events$ = this.#http.get<EventSchemaResponse>(EVENTS_SCHEMA_URL).pipe(
    map((res) => res.events ?? []),
    catchError(() => of([] satisfies readonly EventDefinition[])),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly events = toSignal(this.#events$, { initialValue: [] });

  readonly eventTypeOptions = computed(() =>
    this.events().map((evt) => ({
      value: evt.type,
      label: evt.type,
    })),
  );

  readonly eventMap = computed(() => {
    const map = new Map<string, EventDefinition>();
    for (const evt of this.events()) map.set(evt.type, evt);
    return map;
  });
}

