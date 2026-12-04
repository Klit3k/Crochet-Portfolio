import {Component, effect, inject, input} from '@angular/core';
import {Title} from '@angular/platform-browser';
import {RouterLink} from '@angular/router';
import {ProjectData} from './project-data';

@Component({
  imports: [RouterLink],
  template: `
    <nav aria-label="Nawigacja kolekcji"><a class="back" routerLink="/"><span aria-hidden="true">←</span> Wróć do listy prac</a></nav>
    @if (work.error()) {
      <section class="notice" role="alert"><h1>Karta niedostępna</h1><p>Nie udało się wczytać pracy.</p>
        <button type="button" class="retry" (click)="work.reload()">Spróbuj ponownie</button></section>
    } @else if (work.isLoading()) {
      <p class="notice" role="status">Wczytywanie pracy…</p>
    } @else if (work.value(); as item) {
      <article class="card" aria-labelledby="work-title">
        <figure><img [src]="item.image.src" [alt]="item.image.alt" width="720" height="480"></figure>
        <section class="details">
          <p class="eyebrow"><i></i> Z kolekcji pracowni</p>
          <h1 id="work-title">{{ item.title }}</h1>
          @if (item.price !== null) { <div class="price-row"><span>Cena</span><strong data-price>{{ item.price }}</strong></div> }
          @if (item.description) { <p class="copy">{{ item.description }}</p> }
          @if (item.composition) { <dl><div><dt>Skład</dt><dd>{{ item.composition }}</dd></div></dl> }
        </section>
      </article>
    } @else {
      <section class="notice" role="status"><h1>Nie znaleziono pracy</h1><p>Pod tym adresem nie ma opublikowanego projektu.</p></section>
    }
  `,
})
export class ProjectDetail {
  readonly id = input<string>();
  protected readonly work = inject(ProjectData).detail(this.id);
  private readonly title = inject(Title);

  constructor() {
    effect(() => {
      const label = this.work.error() ? 'Karta niedostępna' : this.work.value()?.title ?? 'Karta pracy';
      this.title.setTitle(`${label} · Pracownia splotu`);
    });
  }
}
