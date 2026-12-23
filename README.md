# Leicero: wersja z własnym serwerem

Każdy, kto ma link, wchodzi od razu do gry. Bez logowania i bez kont.

## Sposób 1: szybka gra z Twojego komputera

1. Zainstaluj Node.js (wersja 18 lub nowsza): https://nodejs.org
2. W folderze z grą uruchom:

       npm install
       npm start

3. Gra działa pod adresem http://localhost:3000

Koledzy w tej samej sieci wchodzą przez adres Twojego komputera, np. http://192.168.1.20:3000

Żeby wpuścić ludzi z internetu, zainstaluj `cloudflared` i w drugim oknie uruchom:

    cloudflared tunnel --url http://localhost:3000

Na ekranie pojawi się adres kończący się na trycloudflare.com. Wyślij go kolegom.
Link działa, dopóki oba okna są otwarte. Za każdym razem jest inny.

## Sposób 2: stały link (Render)

1. Wrzuć zawartość tego folderu do repozytorium na GitHubie (bez `node_modules`).
2. Na https://render.com wybierz New > Blueprint i wskaż to repozytorium.
   Ustawienia są już w pliku `render.yaml`.
3. Po wdrożeniu dostaniesz stały adres. Wyślij go kolegom.

## Osobne pokoje

Dopisz do adresu nazwę pokoju, np. `/?room=marketing`. Każdy pokój to osobna runda.
W jednym pokoju mieści się 16 osób.

## Dobrze wiedzieć

- Kto ma link, ten może wejść. Nie ma hasła.
- Serwer niczego nie zapisuje. Po restarcie runda toczy się dalej u graczy.
- Gra działa bez zabezpieczeń przed oszukiwaniem, jest dla znajomych.
