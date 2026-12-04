# Pracownia splotu · prywatny katalog rękodzieła

Archiwalny opis lokalnego pokazu. Aktualna aplikacja na GitHub Pages: [README.md](README.md).

Pod **`/`** jest krótki wstęp i lista fikcyjnych prac. Dotknięcie całej karty otwiera szczegóły, a „Wróć do listy prac” prowadzi na stronę główną. Prace mają lokalne ilustracje zastępcze, nazwę oraz cenę w złotych, jeśli ją podano. Nie ma zamówień ani płatności.

**Lokalny test katalogu:** `.\demo.cmd test-katalog` (lub `node scripts/catalog-test.mjs`). Używa prawdziwego Angulara, serwera i mobilnego Chromium z symulacją odpowiedzi Content Lake w pamięci. [Raport](dowody/katalog-local/wynik.json) · [lista po pojawieniu się drugiej pracy](dowody/katalog-local/04-dwie.png) · [pusta lista](dowody/katalog-local/01-pusto.png) · [błąd](dowody/katalog-local/05-blad.png). Test nie wymaga tokena.

**[Test katalogu z rzeczywistym Sanity](dowody/katalog-sanity/wynik.json):** odczyt przez testowy mostek MCP pokazał [jedną kartę, gdy druga praca była szkicem](dowody/katalog-sanity/01-jedna-karta-szkic-ukryty.png), a po publikacji i zwykłym odświeżeniu — [dwie karty bez przebudowy](dowody/katalog-sanity/02-dwie-karty-po-publikacji.png); bezpośredniego odczytu katalogu z lokalnym tokenem w tej próbie nie sprawdzano.

**Archiwalny test E2E szczegółów z prawdziwym Sanity:** na tej samej mobilnej karcie widoczne były **119 → 129 → 119 zł** po zwykłych odświeżeniach, bez ponownego budowania ani wdrożenia. [Raport przeglądarki](dowody/mcp/2026-12-04T13-31-02-469Z/wynik.json) · [rewizje i chronologia publikacji](dowody/mcp/2026-12-04T13-31-02-469Z/publikacje.json) · [pierwsze 119 zł](dowody/mcp/2026-12-04T13-31-02-469Z/01-wejscie-119.png) · [129 zł po publikacji](dowody/mcp/2026-12-04T13-31-02-469Z/02-refresh-129.png) · [przywrócone 119 zł](dowody/mcp/2026-12-04T13-31-02-469Z/03-refresh-119.png).

## Zwykłe uruchomienie — wyłącznie Sanity

Domyślny serwer korzysta wyłącznie z opublikowanych projektów w prywatnym zbiorze demo w Sanity. Potrzebuje połączenia HTTPS z Content Lake. W bezpiecznym środowisku **procesu serwera** zapewnij `SANITY_PROJECT_ID`, `SANITY_DATASET` i istniejący `SANITY_READ_TOKEN` tylko do odczytu. Menedżer sekretów może wstrzyknąć je do procesu przy każdym uruchomieniu. Nie jest potrzebny token zapisu. Następnie w katalogu projektu na Windows:

```powershell
.\demo.cmd start
```

Jeżeli masz uprawniony token, ale nie korzystasz z menedżera sekretów, alternatywnie otwórz **nowe okno** PowerShella w katalogu projektu. Poniższe polecenia pytają o konfigurację, maskują wpisywany token i ograniczają zmienne do bieżącego procesu oraz jego serwera. Nie wpisuj wartości w treść poleceń, do pliku `.env` ani do czatu. Zamknij okno po zakończeniu:

```powershell
try {
    $env:SANITY_PROJECT_ID = Read-Host 'Identyfikator uprawnionego projektu'
    $env:SANITY_DATASET = Read-Host 'Nazwa prywatnego zbioru demonstracyjnego'
    $credential = [System.Net.NetworkCredential]::new('', (Read-Host 'Token odczytu Sanity' -AsSecureString))
    $env:SANITY_READ_TOKEN = $credential.Password
    .\demo.cmd start
} finally {
    Remove-Item Env:SANITY_READ_TOKEN, Env:SANITY_PROJECT_ID, Env:SANITY_DATASET -ErrorAction SilentlyContinue
    Remove-Variable credential -ErrorAction SilentlyContinue
}
```

Przed otwarciem portu serwer wymaga poprawnej konfiguracji. Listę pobiera na żądanie: zero publikacji daje komunikat pustej listy, a brak dostępu lub awaria daje komunikat błędu i przycisk ponowienia. Nie przełącza się na przykłady. Po każdym wejściu i odświeżeniu następuje kolejny odczyt. Skrót `start-sanity` jest równoważny `start`.

Otwórz **http://127.0.0.1:4173/**. W Edge lub Chrome naciśnij `F12`, potem `Ctrl+Shift+M` i wybierz telefon lub ustaw szerokość 390 px. To interaktywny, prywatny podgląd mobilny; serwer nasłuchuje tylko na pętli zwrotnej komputera. `Ctrl+C` zatrzymuje pokaz. Gotowy zrzut PNG z sekcji „Dowód” można też obejrzeć na telefonie po skopiowaniu przez USB.

**Interaktywnie na fizycznym Androidzie, bez udostępniania w sieci:** pozostaw uruchomiony serwer na komputerze. Na telefonie włącz debugowanie USB, podłącz go kablem i autoryzuj ten komputer. W drugim terminalu komputera z zainstalowanym Android Platform Tools wykonaj `adb reverse tcp:4173 tcp:4173`. W przeglądarce **telefonu** otwórz **http://127.0.0.1:4173/**. Po pokazie usuń przekierowanie poleceniem `adb reverse --remove tcp:4173`, zatrzymaj serwer i odłącz telefon. Pomiar tej karty wykonano w **emulacji mobilnej**; nie podłączano ani nie testowano fizycznego urządzenia. Na dowolnym telefonie najprostszą opcją pokazu offline pozostaje plik PNG.

Gotowy pakiet Angular w `public/` pozwala uruchomić pokaz bez instalowania pakietów lub kompilowania aplikacji. Domyślny PowerShell na tym komputerze nie ma `node` w `PATH`; `demo.cmd` znajduje dostępne środowisko Node. Odpowiednik `start` z dowolnego katalogu, z tymi samymi zmiennymi serwera:

```powershell
C:\Users\wkli\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe C:\Users\wkli\Crochet-Portfolio\server\start.mjs
```

## Opcjonalny prywatny pokaz offline — wyłącznie na żądanie

Do pokazu bez sieci lub bez dostępu do Sanity uruchom **jawny** `.\demo.cmd start-offline` albo `node server/start.mjs --offline`. Adres i sposób zamknięcia są takie same. Tylko ten tryb pokazu czyta `data/szalik.json`; ekran oznacza go **„Źródło: lokalny plik przykładowy”**. Można również po prostu otworzyć [gotowy PNG za 119 zł](dowody/local/2026-12-04T13-04-03-794Z/03-refresh-119.png).

## Starsze dowody dla szczegółów szalika (przed dodaniem katalogu)

W lokalnym Chromium, przy szerokości 390 px, sprawdzono widoczną cenę **119 → 129 → 119 zł**. Test otworzył kartę, zmienił cenę w roboczej kopii pliku, zwyczajnie odświeżył tę samą kartę, przywrócił cenę i ponownie ją odświeżył. Każdy etap wykonał odrębny `GET /api/product`. Cena w pliku prezentacyjnym pozostała 119 zł.

Drugi przebieg wykonał te same czynności na **lokalnej symulacji API Sanity**. Przeszedł przez adapter używany przez prawdziwy test: kontrolę prywatności zbioru, zapis demonstracyjnego dokumentu, warunkową zmianę ceny, odczyt `published` i warunkowe przywrócenie. Adresy i parametry zapytań były sprawdzane w pamięci, bez ruchu do Sanity. Symulator nie jest usługą Sanity i nie weryfikuje prawdziwych uprawnień, dostępności API ani opóźnień sieciowych.

**W rzeczywistym Sanity opublikowano kolejno 119 → 129 → 119 zł.** Przez autoryzowany MCP utworzono osobny zbiór demonstracyjny, a następnie poleceniem `list_datasets` potwierdzono `aclMode: private`. W nowym zbiorze zarejestrowano jedynie typ dokumentu demo, utworzono szkic i opublikowano kartę. Każdą cenę odczytano z perspektywą `published`. Ostatnia potwierdzona cena to **119 zł**. Publiczny zbiór produkcyjny pozostał bez zmian. [Dowód: trzy opublikowane rewizje, czas UTC i operacje](dowody/sanity-mcp-publikacje.json).

**Pełny test przeglądarkowy (13:31 UTC):** prywatna karta `secret.run` przekazała istniejący token odczytu procesowi Node. Pierwszy zrzut potwierdził 119 zł w Sanity. Dopiero wtedy MCP opublikował 129 zł; po zwykłym odświeżeniu Angular wyświetlił 129 zł. Po drugim zrzucie MCP przywrócił 119 zł i drugi `reload()` potwierdził tę cenę. Chromium 156.0.8078.4, emulacja 390 × 664 pikseli CSS, trzy żądania `GET /api/product` ze statusem 200, bez nagłówka autoryzacji po stronie przeglądarki. Serwer każdego żądania odczytał rzeczywisty prywatny dokument bezpośrednio z API. Pakiet Angular miał identyczny SHA-256 przed i po próbie. Raport, zrzuty i rewizje tego przebiegu są podlinkowane na początku README.

Anonimowy odczyt prywatnego zbioru nie zwrócił produktu. Nie pobierano poświadczeń z MCP, nie wystawiono nowego tokena ani nie zapisano dostępu z karty w projekcie. Do kolejnego startu z Sanity trzeba ponownie udostępnić procesowi istniejące poświadczenie odczytu. Według odrębnej kontroli Cloudflare brakuje udokumentowanej aplikacji Access i adresów Pages do sprawdzenia dostępu bez logowania. Witryna pozostaje wyłącznie lokalna.

### Dowód · 4 grudnia 2026

Dodatkowo, **oddzielny pokaz offline**: [raport JSON](dowody/local/2026-12-04T13-04-03-794Z/wynik.json) · [119 zł przy wejściu](dowody/local/2026-12-04T13-04-03-794Z/01-wejscie-119.png) · [129 zł po odświeżeniu](dowody/local/2026-12-04T13-04-03-794Z/02-refresh-129.png) · [119 zł po przywróceniu](dowody/local/2026-12-04T13-04-03-794Z/03-refresh-119.png).

Polecenia i wyniki z tego komputera:

- `.\demo.cmd build` — zbudowano lokalny pakiet Angular. `.\demo.cmd test-local` — kod 0; Chromium 156.0.8078.4, emulacja telefonu 390 × 664 pikseli CSS. W każdym z dwóch przebiegów trzy odczyty API dały HTTP 200. SHA-256 `public/app.js` przed i po: `bf0e534856635d92f5a8a754ddf8c6cee2152a350b351478d68f5e71404d89f4`.
- `.\demo.cmd start` bez konfiguracji — kod 1 przed otwarciem portu; wymuszony test odmowy dostępu Sanity — kod 1 i komunikat HTTP 403 (bez wartości tokena). Osobny test kontrolny z podstawionym transportem potwierdził trzy zapytania `published`: pierwsze przy starcie i po jednym dla dwóch kolejnych żądań. Drugie żądanie przy awarii dostało 503 bez danych z pliku. To sprawdzenie trybu startowego, nie dowód z Content Lake.
- Serwer z jawnym `--offline` potwierdził `127.0.0.1:4173`, a `GET /api/product` zwrócił `sample` i 119. `GET /.env` i `GET /server/sanity.mjs` zwróciły 404, `POST /api/product` — 405, obcy nagłówek `Origin` — 403. Wymuszona niedostępność źródła w działającym API dała 503 bez przykładowej karty.
- `scripts/price-test.mjs mcp` z uprawnionym tokenem: `wynik: OK`, opublikowano i odczytano na ekranie kolejno 119/129/119. Bez `SANITY_READ_TOKEN` tryb `mcp` kończy pracę przed kontaktem z API.
- Stan po próbie: cena prezentacyjna 119 zł, oba serwery testu i osobny serwer demonstracyjny zakończone. `Get-NetTCPConnection -LocalPort 4173 -State Listen` nie znalazło nasłuchu. Nie powstał commit, tunel ani wdrożenie.

## Powtórzenie testu lokalnego

```powershell
.\demo.cmd test-local
```

Polecenie uruchamia test katalogu i regresję cen szczegółów na własnych krótkotrwałych serwerach na `127.0.0.1`. Katalog przechodzi od zera przez jedną widoczną pracę i drugą zapisaną jako szkic do dwóch po zwykłym odświeżeniu. Sprawdza też kliknięcie, powrót, bezpośredni adres, dwa identyczne tytuły, brak ceny, cenę zerową, błąd API i ponowienie. Przeglądarka pobiera dane tylko z lokalnego serwera bez tokena. Raport katalogu i mobilne zrzuty trafiają do `dowody/katalog-local/`, regresja cen do `dowody/local/`. Oba testy porównują SHA-256 pakietu aplikacji przed i po próbie. Nie trzeba wcześniej uruchamiać pokazu.

## Sanity: tryb tylko do odczytu

Do już istniejącego, przeznaczonego do tego celu prywatnego projektu i zbioru potrzebne są **nazwy zmiennych środowiskowych**:

- `SANITY_PROJECT_ID` — identyfikator projektu;
- `SANITY_DATASET` — nazwa zbioru;
- `SANITY_READ_TOKEN` — serwerowy token odczytu opublikowanego dokumentu w tym zbiorze.

Po zapewnieniu tych zmiennych w środowisku procesu uruchom `.\demo.cmd start` (w innych systemach: `node server/start.mjs`). Otwórz `http://127.0.0.1:4173/`. Katalog czyta wszystkie dokumenty typu `crochetPortfolioDemo` w perspektywie `published` z dedykowanego zbioru demo. Nie trzeba przypisywać pracy technicznych znaczników `demoOwner` lub `demoPriceTest`; służą historycznemu testowi zapisu. Zbiór i model nie uległy zmianie.

Przy wejściu lub odświeżeniu Angular pobiera `/api/projects` albo `/api/projects/<slug>` z `cache: 'no-store'`. Serwer odpytuje bezpośrednio wersjonowane `api.sanity.io` (**bez `apicdn`**); odpowiedź HTTP również ma `Cache-Control: no-store`. Po opublikowaniu kolejnego fikcyjnego projektu odśwież `/`, bez przebudowy ani restartu. Token odczytu pozostaje na serwerze. Ilustracje i pozostałe pliki publiczne są serwowane lokalnie z jawnej listy.

Model nie ma pola slugu ani zdjęcia. Adres `/projekty/<nazwa-ascii>~<_id>` zawiera czytelną nazwę i trwały identyfikator; szczegóły wybierane są po tym identyfikatorze. Dwie identyczne nazwy dają różne adresy, a stary link nadal działa po zmianie nazwy. Adres szalika: `/projekty/szalik-w-kolorze-owsa~crochet-portfolio.demo.oat-scarf.v1`. Dawna wersja pokazywała jedyną kartę pod `/` i nie miała osobnej trasy szczegółów; istniejący endpoint `GET /api/product` nadal zwraca szalik w poprzednim formacie.

## Test mobilny: publikacja przez MCP, przeglądarka z niezależnym odczytem

Na tym komputerze **jedyny potrzebny sekret** dla prywatnej karty `secret.run` to `SANITY_READ_TOKEN`. Polecenie odczytuje kartę z prywatnego zbioru wskazanego w [raporcie publikacji](dowody/mcp/2026-12-04T13-31-02-469Z/publikacje.json) i nie potrzebuje tokena zapisu:

```powershell
C:\Users\wkli\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe C:\Users\wkli\Crochet-Portfolio\scripts\price-test.mjs mcp
```

1. Rozpocznij od opublikowanego 119 zł. Przeglądarka pobiera prawdziwą kartę i zapisuje `01-wejscie-119.png` w nowym katalogu `dowody/mcp/`.
2. Dopiero po tym zrzucie wykonaj przez MCP `patch_documents` z aktualną `_rev` i `publish_documents` z odczytaną rewizją szkicu: zmiana tylko `price` na 129. Dotyczy wyłącznie dokumentu `crochet-portfolio.demo.oat-scarf.v1` o znanym typie i znaczniku. Jeśli istnieje niespodziewany szkic lub nowsza rewizja, przerwij.
3. Proces kontrolny czeka na zmianę `published` (do 3 min), po czym wykonuje zwykły `reload()` tej samej karty. Angular wykonuje **swój własny świeży odczyt**, niezależny od odczytów kontrolnych. Po `02-refresh-129.png` przywróć analogicznie 119 przez MCP, zabezpieczając zapis przed konfliktem.
4. Drugi `reload()` dokumentuje 119; wynik zawiera zrzuty, viewport, liczbę żądań i hash niezmienionego pakietu. Jeśli próba zatrzyma się po publikacji 129, właściciel zmiany przywraca 119 tylko z kontrolą rewizji. Odczyty ani logi nie zawierają wartości sekretu.

Serwer potrzebuje uprawnienia do **odczytu** opublikowanego dokumentu w prywatnym zbiorze demonstracyjnym. Test użył istniejącego sekretu przekazanego wyłącznie do środowiska procesu przez prywatną kartę — bez pliku `.env`, argumentu polecenia i wypisywania wartości. Zapisy wykonał MCP. Nie jest potrzebny nowy token ani token zapisu dla serwera.

### Alternatywny test bez MCP (wyłącznie przy istniejących uprawnieniach zapisu)

**Warunek:** właściciel potwierdził konkretny dedykowany prywatny projekt i zbiór oraz udzielił zgody na utworzenie dokumentu i dwie zmiany jego opublikowanej ceny. Sama obecność poświadczeń nie jest taką zgodą. Polecenie nie tworzy zbioru, nie zmienia jego widoczności ani nie uruchamia witryny w internecie. Potrzebuje dostępu HTTPS z procesu testującego do API uprawnionego projektu.

Ten wariant wykonuje zmiany przez API zamiast MCP i nie jest potrzebny w obecnym projekcie. Polecenie niezależne od `PATH` i katalogu bieżącego:

```powershell
C:\Users\wkli\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe C:\Users\wkli\Crochet-Portfolio\scripts\price-test.mjs sanity
```

Skrót z katalogu projektu: `.\demo.cmd test-sanity`. Opcja dla **jednego prywatnego pola**: `SANITY_DEMO_ACCESS` zawiera obiekt JSON z pięcioma poniższymi kluczami, każdy o wartości tekstowej. Alternatywnie karta może przekazać je jako pięć osobnych zmiennych. Pierwszeństwo ma zawartość `SANITY_DEMO_ACCESS`; nie jest uzupełniana z innych zmiennych. Nie przekazuj wartości jako argumentów polecenia. Skrypty nie ładują plików `.env`.

- `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_READ_TOKEN` — jak w trybie odczytu;
- `SANITY_WRITE_TOKEN` — osobny token z możliwością potwierdzenia prywatności zbioru, odczytu dokumentu, jego szkiców i wersji oraz utworzenia/zmiany dokumentu testowego;
- `SANITY_DEMO_TARGET` — potwierdzenie dokładnego celu w formacie *identyfikator projektu/nazwa zbioru*. Musi odpowiadać dwóm pierwszym polom.

Test sprawdza oznaczenie zbioru jako `private` w API. Dla ustalonego ID wykonuje wyłącznie `create` lub używa istniejącego dokumentu zgodnego ze znacznikiem, typem i pełną treścią wzorca za 119 zł. W razie kolizji z innym dokumentem, szkicem lub wersją przerywa. W mobilnej przeglądarce mierzy 119 zł, zapisuje **bezpośrednio opublikowaną** cenę 129 zł, czeka na potwierdzenie zapisu `visibility=sync`, robi `reload()` i mierzy 129 zł. Następnie przywraca 119 zł i potwierdza je drugim odświeżeniem. Nie kompiluje, nie przeładowuje serwera ani nie wdraża strony. Dowód prawdziwego przebiegu trafia wyłącznie do `dowody/sanity/`.

Obie zmiany są warunkowe (`ifRevisionID`); przywrócenie jest podejmowane również po błędzie pomiaru. Jeśli ktoś równolegle zmieni dokument, sieć przerwie potwierdzenie operacji lub proces zostanie siłowo zakończony, cena może wymagać sprawdzenia przez właściciela. Nie ponawia się zapisu na nowszej rewizji. Nowo utworzony, prawidłowo sprawdzony dokument pozostaje za 119 zł do prezentacji. Błąd kończy polecenie kodem niezerowym; próbę bez konfiguracji zweryfikowano jako przerwaną przed połączeniem. Dla innych systemów odpowiednikiem jest `node scripts/price-test.mjs sanity`.

## Pliki i narzędzia

- `src/main.ts` — komponent Angular; `public/index.html`, `public/styl.css`, `public/szalik.svg` — oprawa i własna ilustracja; `public/app.js` i `public/app.js.LEGAL.txt` — gotowy pakiet i licencje.
- `data/szalik.json` — treść przykładowa. `server/app.mjs`, `server/start.mjs`, `server/product.mjs`, `server/sanity.mjs` — lokalny HTTP, uruchomienie, walidacja danych i serwerowy odczyt Sanity.
- `scripts/demo-document.mjs` — ograniczone zapisy testowe; `scripts/price-test.mjs` — test mobilny i zapis dowodów; `scripts/simulated-api.mjs` — odseparowany symulator do testu offline.
- `demo.cmd`, `package.json`, `scripts/build.mjs`, `.gitignore` — polecenia, wersje pakietów, build i wyłączenie zależności oraz lokalnych plików środowiska z Git.

Tutaj użyto Node 24.22.3, Angular 22.2.4, esbuild 0.28.2 i Playwright 1.64.1 z lokalnym Chromium. Nie pobierano pakietów przez sieć: archiwa rozpakowano z istniejącego cache npm po weryfikacji SHA-512. Po zmianach komponentu pakiet odbudowuje `.\demo.cmd build`. Zmiana danych nie wymaga tego kroku. Na innym komputerze do samych testów lub przebudowy potrzebne są też zależności z `package.json` oraz Chromium zgodne z Playwright; sam pokaz wymaga jedynie Node i dostarczonych plików. Repozytorium nie zawiera usługi Studio ani wdrożenia w Cloudflare.
