import {Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {ProjectData} from './project-data';

@Component({
  imports: [RouterLink],
  template: `
    <section class="cover" aria-labelledby="welcome">
      <div class="intro">
        <p class="eyebrow"><i></i> Z pracowni szydełka</p>
        <h1 id="welcome">Oczko po oczku</h1>
        <p>Każda praca zaczyna się od jednego motka. Zajrzyj do kolekcji i zobacz z bliska sploty, kolory oraz materiały.</p>
      </div>
      <img class="cover-art" src="assets/wloczka.svg" alt="" width="640" height="470">
    </section>
    <section aria-labelledby="collection" class="collection">
      <h2 class="list-title" id="collection">Moje prace</h2>
      @if (projects.error()) {
        <div class="notice" role="alert"><p>Nie udało się wczytać kolekcji.</p>
          <button type="button" class="retry" (click)="projects.reload()">Spróbuj ponownie</button></div>
      } @else if (projects.isLoading()) {
        <p class="notice" role="status">Wczytywanie prac…</p>
      } @else if (projects.value(); as items) {
        @if (items.length) {
          <ul class="projects" aria-label="Moje prace">
            @for (work of items; track work.id; let first = $first) {
              <li><a class="project-link" [routerLink]="['/projekty', work.id]">
                <img [src]="work.image.src" alt="" width="720" height="480" [attr.loading]="first ? 'eager' : 'lazy'">
                <div class="project-label"><h3>{{ work.title }}</h3>
                  @if (work.price !== null) { <span class="list-price">{{ work.price }}</span> }
                </div>
              </a></li>
            }
          </ul>
        } @else {
          <p class="notice" role="status">Nie ma jeszcze opublikowanych prac. Zajrzyj tu ponownie, gdy pojawi się pierwsza.</p>
        }
      }
    </section>
  `,
})
export class ProjectList {
  protected readonly projects = inject(ProjectData).list();
}
