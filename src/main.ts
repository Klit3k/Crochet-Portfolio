import '@angular/compiler';
import {Component, enableProdMode, signal} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';

type Source = 'sample' | 'sanity' | 'simulation';
type Project = {title: string; price: number | null; image: string};
type Summary = Project & {slug: string};
type Details = Project & {description: string; composition: string};
type View =
  | {kind: 'loading' | 'error' | 'missing'}
  | {kind: 'list'; projects: Summary[]; source: Source}
  | {kind: 'detail'; product: Details; source: Source};

@Component({
  selector: 'katalog-prac',
  standalone: true,
  host: {'(window:pageshow)': 'onPageShow($event)'},
  template: `
    @if (slug) {
      <nav aria-label="Nawigacja katalogu"><a class="back" href="/"><span aria-hidden="true">←</span> Wróć do listy prac</a></nav>
    } @else {
      <section class="intro" aria-labelledby="welcome">
        <p class="eyebrow"><i></i> Katalog rękodzieła</p>
        <h1 id="welcome">Oczko po oczku</h1>
        <p>Witaj w mojej pracowni! Zobacz, co można wyczarować z włóczki i szydełka. Wybierz pracę, żeby przyjrzeć się jej z bliska.</p>
      </section>
      <h2 class="list-title">Moje prace</h2>
    }
    @let current = view();
    @switch (current.kind) {
      @case ('list') {
        @if (current.projects.length) {
          <ul class="projects" aria-label="Moje prace">
            @for (project of current.projects; track project.slug) {
              <li><a class="project-link" [href]="'/projekty/' + project.slug">
                <img [src]="project.image" alt="" width="640" height="470">
                <div class="project-label">
                  <h3>{{project.title}}</h3>
                  @if (project.price !== null) { <span class="list-price">{{money.format(project.price)}}</span> }
                </div>
              </a></li>
            }
          </ul>
        } @else {
          <p class="notice" role="status">Nie ma jeszcze opublikowanych prac. Zajrzyj tu ponownie, gdy pojawi się pierwsza.</p>
        }
        <p class="source list-source" data-source>Źródło: {{sources[current.source]}}</p>
      }
      @case ('detail') {
        @let product = current.product;
        <article class="card" aria-labelledby="title">
          <figure>
            <img [src]="product.image" width="640" height="470" [alt]="product.image === '/szalik.svg' ? 'Rysunek owsianego szalika z frędzlami.' : 'Ilustracja zastępcza: motek włóczki z szydełkiem.'">
            <figcaption>Autorska ilustracja zastępcza</figcaption>
          </figure>
          <section class="details">
            <p class="eyebrow"><i></i> Katalog splotów</p>
            <h1 id="title">{{product.title}}</h1>
            @if (product.price !== null) {
              <div class="price-row"><span>Cena przykładowa</span><strong data-price>{{money.format(product.price)}}</strong></div>
            }
            @if (product.description) { <p class="copy">{{product.description}}</p> }
            @if (product.composition) { <dl><div><dt>Skład</dt><dd>{{product.composition}}</dd></div></dl> }
            <p class="source" data-source>Źródło: {{sources[current.source]}}</p>
          </section>
        </article>
      }
      @case ('missing') {
        <section class="notice" role="status"><h1>Nie znaleziono pracy</h1><p>Pod tym adresem nie ma opublikowanego projektu.</p></section>
      }
      @case ('error') {
        <section class="notice" role="alert">
          @if (slug) { <h1>Karta niedostępna</h1> } @else { <h3>Lista prac jest niedostępna</h3> }
          <p>Nie udało się pobrać danych. <button class="retry" (click)="load()">Spróbuj ponownie</button></p>
        </section>
      }
      @case ('loading') { <p class="notice" role="status">{{slug ? 'Wczytywanie karty…' : 'Wczytywanie listy prac…'}}</p> }
    }
  `
})
class Catalog {
  readonly slug = location.pathname.split('/')[2];
  readonly view = signal<View>({kind: 'loading'});
  readonly sources = {
    sample: 'lokalny plik przykładowy',
    sanity: 'Sanity · dokument opublikowany',
    simulation: 'lokalna symulacja API Sanity',
  };
  readonly money = new Intl.NumberFormat('pl-PL', {
    style: 'currency', currency: 'PLN', minimumFractionDigits: 0, maximumFractionDigits: 2,
  });
  private request?: AbortController;

  ngOnInit() { this.load(); }

  onPageShow(event: PageTransitionEvent) {
    if (event.persisted) this.load();
  }

  async load() {
    this.request?.abort();
    const request = this.request = new AbortController();
    this.view.set({kind: 'loading'});
    try {
      const path = this.slug ? '/api/projects/' + this.slug : '/api/projects';
      const response = await fetch(path, {cache: 'no-store', signal: request.signal});
      if (this.slug && response.status === 404) {
        this.view.set({kind: 'missing'});
        return;
      }
      if (!response.ok) throw new Error('Błąd odczytu');
      const data = await response.json();
      if (request.signal.aborted) return;
      if (this.slug) {
        this.view.set({kind: 'detail', product: data.product, source: data.source});
        document.title = data.product.title + ' · Pracownia splotu';
      } else {
        this.view.set({kind: 'list', projects: data.projects, source: data.source});
      }
    } catch {
      if (!request.signal.aborted) this.view.set({kind: 'error'});
    }
  }
}

enableProdMode();
bootstrapApplication(Catalog);
