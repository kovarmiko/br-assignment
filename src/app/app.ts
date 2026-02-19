import { ChangeDetectionStrategy, Component } from '@angular/core';

import { CustomerFilter } from './customer-filter/customer-filter';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CustomerFilter],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
}
