import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

let nextStarId = 0; // module-level counter: each instance gets a unique radio group name

@Component({
  selector: 'app-star-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './star-rating.html',
  styleUrl: './star-rating.scss',
})
export class StarRating {
  value = input(0);
  label = input('Rating');
  readOnly = input(false);

  rated = output<number>();

  readonly stars = [1, 2, 3, 4, 5];
  readonly uid = `star-rating-${nextStarId++}`;
}