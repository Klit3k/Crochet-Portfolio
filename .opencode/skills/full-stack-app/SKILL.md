---
name: full-stack-app
description: Stosuj przy tworzeniu, rozbudowie i przeglądzie aplikacji full-stack z frontendem Angular i serwerowym API. Obejmuje strukturę projektu, komponenty i stan, kontrakt HTTP, SSR, bezpieczeństwo oraz testy od widoku po źródło danych.
---

# Angular full-stack: od widoku do danych

## Zacznij od projektu i jednej funkcji

1. W istniejącym repozytorium przeczytaj `package.json`, README i punkty wejścia klienta i serwera. Ustal wersję Angulara, sposób budowania oraz polecenia testowe. Dobieraj API do zainstalowanej wersji; dodanie ekranu nie wymaga migracji całej aplikacji.
2. Dla nowego projektu dobierz Node.js i TypeScript według [tabeli zgodności Angulara](https://angular.dev/reference/versions). Zacznij od [Angular CLI](https://angular.dev/cli/new), np. `ng new katalog --routing --strict` dla aplikacji z kilkoma trasami. Zachowaj ścisłe sprawdzanie typów i szablonów (`strict`, `strictTemplates`). Backend dobierz do potrzeb i środowiska wdrożenia; Angular nie wymaga konkretnego frameworka serwerowego.
3. Przed implementacją opisz jeden scenariusz użytkownika: jaki adres otwiera, jakiego żądania wymaga widok, co zwróci serwer i co użytkownik zobaczy przy braku danych lub awarii. Zrealizuj ten przepływ przez wszystkie warstwy, zanim dodasz kolejną funkcję.

## Organizuj klienta według funkcji

- Trzymaj razem komponent, szablon, style, kod dostępu do danych danej funkcji i jej testy jednostkowe. Na przykład w `src/app/katalog/` umieść `lista-prac.ts`, `lista-prac.html` i `lista-prac.spec.ts`. Zachowaj jeden temat na plik i nazwy rozdzielane łącznikiem. Współdziel kod, gdy rzeczywiście ma kilku odbiorców. [Angular Style Guide](https://angular.dev/style-guide)
- W nowym kodzie używaj komponentów standalone. Komponent odpowiada za prezentację i interakcję; pobieranie danych zamknij w serwisie, a niezależne reguły w funkcjach. Zależności pobieraj przez `inject()`. Do komunikacji rodzic–dziecko preferuj `input()` i `output()`. W Angularze 22 standalone i strategia `OnPush` są domyślne. [Zalecenia zespołu Angular](https://angular.dev/ai/develop-with-ai)
- Stan widoku trzymaj w `signal()`, wartości pochodne wyrażaj przez `computed()`. Jeśli liczba widocznych prac wynika z listy, oblicz ją z listy zamiast aktualizować dwa pola. RxJS wykorzystuj tam, gdzie liczy się przebieg w czasie, np. `switchMap` dla wyszukiwania, w którym nowe zapytanie zastępuje poprzednie.
- W szablonie używaj `@if` i `@for`; dla zmiennej listy śledź elementy po trwałym identyfikatorze, np. `@for (praca of prace(); track praca.id)`. Do nawigacji używaj linków, do operacji przycisków. Zapewnij etykiety, widoczny fokus i obsługę klawiaturą. [Dostępność w Angularze](https://angular.dev/best-practices/a11y)
- Ekran startowy powinien szybko się wyświetlać. Rzadziej odwiedzane funkcje ładuj na żądanie przez `loadComponent` lub `loadChildren`, jeśli aplikacja korzysta z Angular Routera. [Strategie ładowania tras](https://angular.dev/guide/routing/loading-strategies)

## Określ kontrakt klient–serwer

- Zapisz metodę, ścieżkę, wymagane pola, dopuszczalne wartości i znaczenie odpowiedzi. Przykład z katalogu: `GET /api/projects` zwraca `200` z obiektem zawierającym `source` i tablicę `projects`. Pusta tablica oznacza udany odczyt. Brak pojedynczej pracy pod jej adresem daje `404`, a niedostępność źródła `503`. Widok rozróżnia ładowanie, wynik, pustą listę i błąd z możliwością ponowienia.
- W nowym kliencie użyj typowanego `HttpClient`. Wywołanie `http.get<OdpowiedzKatalogu>('/api/projects')` opisuje oczekiwany typ, ale nie sprawdza JSON-u podczas działania. Waliduj dane na granicy z niezaufanym źródłem, a do przeglądarki zwracaj jedynie pola potrzebne widokowi. Przy zmianie kontraktu uwzględnij obecnych odbiorców. [Żądania HTTP w Angularze](https://angular.dev/guide/http/making-requests)
- Serwer odpowiada za walidację wejścia, reguły biznesowe i dostęp do danych. Na chronionym endpoincie sprawdzaj tożsamość oraz uprawnienie do konkretnego zasobu przy każdym żądaniu. Guard routera poprawia nawigację, lecz nie chroni API. Sekrety bazy lub CMS pozostają w procesie serwera; pliki `environment` klienta trafiają do publicznego pakietu. Zwracaj użyteczne błędy bez tokenów i śladów stosu. [Angular: guardy](https://angular.dev/guide/routing/route-guards) · [OWASP: REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- Wyświetlaj tekst z API przez interpolację. Gdy funkcja wymaga HTML, korzystaj z mechanizmów sanitacji Angulara; nie oznaczaj treści użytkownika jako zaufanej przez `bypassSecurityTrustHtml`. Przy sesjach opartych na cookies uzgodnij ochronę przed CSRF po obu stronach: sam nagłówek wysłany przez klienta nie zastępuje weryfikacji na serwerze. [Bezpieczeństwo Angulara](https://angular.dev/best-practices/security)

## Dobierz renderowanie do trasy

Aplikacja z serwerowym API może renderować widoki w przeglądarce (CSR). Dla publicznej, rzadko zmienianej strony rozważ prerendering przy budowaniu (SSG); dla treści, które muszą być aktualne już w pierwszym HTML-u, rozważ renderowanie na żądanie (SSR). Nie prerenderuj danych użytkownika do publicznych plików. Przy SSR odwołania do DOM wykonuj w przeglądarce, np. przez `afterNextRender`, i sprawdź, czy cache nie udostępnia prywatnej odpowiedzi innemu użytkownikowi. [Renderowanie hybrydowe w Angularze](https://angular.dev/guide/ssr)

## Sprawdź cały przepływ

- Test jednostkowy sprawdza regułę lub zachowanie komponentu. Dla serwisu z `HttpClient` użyj `HttpTestingController`, aby potwierdzić metodę, URL i zachowanie po błędzie bez zewnętrznej sieci. [Testowanie Angulara](https://angular.dev/guide/testing) · [Testy klienta HTTP](https://angular.dev/guide/http/testing)
- Test integracyjny wywołuje rzeczywisty handler API z kontrolowanym źródłem danych. Sprawdź status i ciało dla sukcesu oraz istotnych przypadków granicznych: pustej listy, nieznanego identyfikatora, awarii źródła lub odmowy dostępu na chronionej trasie.
- Uruchom build i testy poleceniami projektu. W próbie przeglądarkowej przejdź główną ścieżkę użytkownika, np. lista → szczegóły → odświeżenie bezpośredniego adresu. W wyniku podaj wykonane polecenia i rozróżnij kontrolowane źródło testowe od rzeczywistej usługi.

**W Crochet-Portfolio:** repozytorium źródłowe i zbiór demo pozostają prywatne. Jeśli prywatne GitHub Pages są niedostępne, publiczny może być tylko statyczny podgląd fikcyjnych prac. Do Pages przeznaczone jest wyłącznie `dist/pages-preview/` (`npm run build:preview`, `npm run test:preview`), bez odczytu CMS. Ten sam frontend w trybie `npm run build` tworzy `dist/pages/` z anonimowym odczytem z `sanity-project.json`; testuje go `npm run test:pages`. Studio jest w `studio/`. Prywatny katalog na żywo używa `src/main.ts`, `server/` i własnego buildu: `.\demo.cmd build` oraz `.\demo.cmd test-local`. Jego token zostaje na serwerze.
