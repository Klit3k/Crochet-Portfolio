import {provideHttpClient} from '@angular/common/http';
import {Component} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {provideRouter, RouterLink, RouterOutlet, withComponentInputBinding, withHashLocation, withInMemoryScrolling} from '@angular/router';
import {ProjectList} from './projects/project-list';
import {portfolioLabel} from './projects/project-data';

@Component({
  selector: 'portfolio-app',
  imports: [RouterLink, RouterOutlet],
  template: `
    <div class="shell">
      <header>
        <a class="brand" routerLink="/" aria-label="Pracownia splotu — strona główna">
          <svg width="28" height="30" viewBox="0 0 28 30" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 23 22 5M5 8l14 14M2 14l12 12M11 5l14 14"/><path d="m4 8 3-3m13 19 3-3"/></g></svg>
          Pracownia splotu
        </a>
        <span class="tag">{{ label }}</span>
      </header>
      <main tabindex="-1" #content><router-outlet (activate)="content.focus({preventScroll: true})" /></main>
      <footer><span>Pracownia splotu</span><span>Ręcznie wykonane <b aria-hidden="true">✳</b></span></footer>
    </div>
  `,
})
class PortfolioApp {
  protected readonly label = portfolioLabel;
}

bootstrapApplication(PortfolioApp, {providers: [
  provideHttpClient(),
  provideRouter([
    {path: '', pathMatch: 'full', component: ProjectList, title: 'Moje prace · Pracownia splotu'},
    {path: 'projekty/:id', loadComponent: () => import('./projects/project-detail').then(m => m.ProjectDetail)},
    {path: '**', redirectTo: ''},
  ], withHashLocation(), withComponentInputBinding(), withInMemoryScrolling({scrollPositionRestoration: 'enabled'})),
]});
