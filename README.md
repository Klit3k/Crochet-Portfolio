# Pracownia splotu

Podgląd na **GitHub Pages** pokazuje dwie fikcyjne prace: **Szalik w kolorze owsa** (119 zł) i **Czapkę w kolorze wrzosu** (89 zł). To statyczna wersja opublikowanych kart, z lokalnymi ilustracjami, opisami i składem. Działa bez serwera API, sesji Sanity i tokenów. [Zrzut katalogu po publikacji drugiej pracy](dowody/katalog-sanity/02-dwie-karty-po-publikacji.png) można też obejrzeć bezpośrednio w prywatnym repozytorium.

## Podgląd bez GitHub Pages

Po `npm ci` uruchom `npm run start:preview` (na tym komputerze również `.\demo.cmd start-preview`) i otwórz `http://localhost:4200`. To ten sam katalog demonstracyjny, który zawiera build przeznaczony na Pages. Nie pobiera kolejnych prac ani szkiców z CMS.

## Uruchomienie lokalne z treścią na żywo

Wymagany Node.js **24.15 lub nowszy z linii 24** i npm. W katalogu głównym:

```sh
npm ci
npm start
```

Otwórz `http://localhost:4200`. W tym wariancie po publikacji w Studio wystarczy odświeżyć stronę. Serwer deweloperski przekazuje anonimowe zapytania do Sanity; nie trzeba zmieniać CORS. Na Windows po instalacji zależności można też użyć `.\demo.cmd start-pages`, `.\demo.cmd build-pages` i `.\demo.cmd test-pages`. Build `npm run build` czyta z Sanity bezpośrednio; nie podawaj tokena w ustawieniach aplikacji ani w GitHub Actions.

Plik [`sanity-project.json`](sanity-project.json) zawiera wspólną, publiczną konfigurację frontendu i Studio: projekt `4215nmpp`, zbiór `production`. Przy użyciu własnego projektu wskaż tam jego identyfikator oraz **publiczny** zbiór i przebuduj aplikację. W publicznym zbiorze umieszczaj wyłącznie treści przeznaczone do publicznego odczytu. Prywatne demonstracje z `crochet-demo` są oddzielne.

## Dodanie pierwszej pracy

Lokalny panel redakcyjny ma własne zależności. W drugim terminalu, z katalogu głównego:

```sh
npm --prefix studio ci
npm --prefix studio run dev
```

Na Windows, po instalacji zależności Studio, skrótem jest `.\demo.cmd start-studio`. Otwórz `http://localhost:3333` i zaloguj się kontem z prawem edycji zbioru. Origin **Studio** wymaga `Allow credentials` (w tym projekcie `http://localhost:3333` jest już dodany). Wybierz **Praca szydełkowa → nowy dokument**, wpisz nazwę i kliknij **Publish**. Możesz dodać zdjęcie z opisem dla czytników ekranu, opis pracy, skład i cenę. Bez zdjęcia pojawi się lokalna ilustracja; puste pole ceny ją ukrywa, a `0` pokazuje `0 zł`. Szkice nie trafiają do portfolio. Samo uruchomienie lub zbudowanie Studio nie tworzy ani nie publikuje dokumentów.

## Udostępnienie podglądu z prywatnego repozytorium

1. Sprawdź **Settings → Pages** w **prywatnym** repozytorium. GitHub Pro, Team i Enterprise Cloud obsługują Pages z prywatnych repozytoriów. [Prywatną widoczność samej witryny](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site) oferuje organizacja Enterprise Cloud. Jeśli jest niedostępna, publicznie może być widoczny wyłącznie statyczny pokaz fikcyjnych prac. Free nie obsługuje Pages z prywatnego repozytorium; sam push nadal pozwala osobom z dostępem obejrzeć powyższy zrzut.
2. W **Settings → Pages → Build and deployment → Source** wybierz **GitHub Actions**. Nie wybieraj gałęzi jako źródła i nie zmieniaj widoczności repozytorium ani zbioru danych. W tym wariancie nie trzeba konfigurować Sanity, CORS ani sekretów na GitHub.
3. Na domyślnej gałęzi wybierz **Actions → Publikacja podglądu na GitHub Pages → Run workflow**. Wskaż oczekiwaną widoczność samej witryny (`private` lub `public`). [Workflow](.github/workflows/pages.yml) buduje i testuje wyłącznie `dist/pages-preview/`, sprawdza widoczność repozytorium i ustawienia Pages, a następnie wysyła ten artefakt do publikacji. Push kodu nie uruchamia wdrożenia. Źródła, mapy źródłowe, Studio, raporty i zrzuty pozostają poza artefaktem.
4. Otwórz adres HTTPS z **Settings → Pages → Visit site** lub przy zadaniu `deploy`. Linki w formacie `…/#/projekty/szalik-w-kolorze-owsa` działają także po odświeżeniu i pod podścieżką repozytorium. Publiczną witrynę można sprawdzić poleceniem `npm run test:preview -- --url=https://ADRES-WITRYNY/`.

Aktualizacja pokazu wymaga zmiany wybranej treści w `src/portfolio/projects/project-data.preview.ts` lub `data/szalik.json`, nowego buildu i ponownego uruchomienia workflow. Osobny prywatny katalog z bieżącym odczytem przez serwer opisuje [README-demo.md](README-demo.md).

## Build i weryfikacja

```sh
npm run build:preview
npx playwright install chromium
npm run test:preview
```

Test sprawdza listę plików artefaktu, obie karty z cenami, linki do szczegółów po odświeżeniu, ilustracje i brak żądań poza witrynę. Na Windows: `.\demo.cmd build-preview` i `.\demo.cmd test-preview`.

Osobny wariant czytający z Sanity:

```sh
npm run build
npm run test:pages
```

Test uruchamia rzeczywisty build z `dist/pages/` w podkatalogu zwykłego serwera statycznego i podstawia odpowiedzi Sanity. Sprawdza nawigację, odświeżenie adresu szczegółów, cenę zerową i brak ceny, zdjęcie i ilustrację, brak dokumentu, awarię oraz ponowienie. Na Linuksie bez bibliotek Chromium użyj `npx playwright install --with-deps chromium`.

Opcjonalny test **rzeczywistego**, anonimowego odczytu: zatrzymaj lokalne Studio, aby zwolnić port 3333, i uruchom `npm run test:pages -- --live`. Ten wariant otwiera tę samą aplikację z dozwolonego originu `http://localhost:3333`, sprawdza HTTP 200 oraz liczbę wyświetlonych prac. Nie zapisuje nic w Sanity.

### Kontrakt odczytu

[`src/portfolio/projects/project-data.ts`](src/portfolio/projects/project-data.ts) wykonuje `GET https://<projekt>.api.sanity.io/v2025-02-19/data/query/<zbiór>` z perspektywą `published`, bez cookies i bez tokena. Lista pobiera pola kart typu `crochetProject`; szczegóły dodatkowo pobierają opis i skład, wiążąc ID jako parametr GROQ `$id`. `result: []` oznacza pusty katalog, `result: null` — brak pracy pod danym linkiem. Awaria API, niepoprawna odpowiedź lub odmowa CORS wyświetla komunikat błędu i pozwala ponowić odczyt. Model dla redaktora jest w [`studio/sanity.config.ts`](studio/sanity.config.ts).

**Starszy pokaz prywatny:** `demo.cmd`, lokalne API i testy regresji pozostają dostępne; instrukcje i wcześniejsze dowody są w [README-demo.md](README-demo.md). Pliki pokazu, Studio i katalog `dowody/` nie wchodzą do artefaktu Pages.
