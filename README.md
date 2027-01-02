# SDH Krásná – web

## Co je kde
| Složka / soubor | K čemu je |
|---|---|
| `index.html` | kostra stránky a seznam souborů, které se načítají |
| `js/web.js` | jádro webu: stránky, výpočty, formuláře, ukládání |
| `js/start.js` | spuštění: ukáže data uložená z minula, stáhne čerstvá, přihlášení |
| `js/sprava.js` | Admin panel po částech, grafika výsledku na Instagram, tabulka ligy z vloženého oficiálního pořadí (nastaveni/liga-…), chybějící údaje u závodů a jejich hromadné doplnění, průvodce členů (komu co chybí), docházka za rok a kdo nepřišel bez omluvy, výstroj s podpisy a vrácením (načte se jen správcům) |
| `js/ucet.js` | přihlášení, registrace, nové heslo, hláška při otevření uvnitř Instagramu, Messengeru apod. |
| `js/clenove.js` | fotky od členů do galerie (schvaluje správce) a zimní výzva s fotkou jako důkazem; načte se až po přihlášení |
| `js/sekce.js` | rámeček „Jen pro členy“ v menu a jeho stránky: Můj přehled (moje čísla, co máš vyřídit, příští závod, moje omluvy), Přijdu / nepřijdu (omluvy s důvodem a lhůtou), Nebudu od – do, Pravidla týmu s potvrzením, průvodce třemi kroky (web na ploše, upozornění, pravidla), Moje výstroj s podpisem prstem, Ankety; načte se až po přihlášení |
| `js/napady.js`, `css/napady.css` | den závodu (Dashboard se ráno sám přepne: odpočet, sraz, sestava, navigace), Kam jsme dojeli, fotky v detailu závodu a vysvětlivky zkratek pro návštěvníky |
| `js/nahled.js` | Zobrazit jako člen: správce vidí web očima vybraného člena, jen ke čtení |
| `js/evropa.js` | obrys Evropy pro Kam jsme dojeli (Natural Earth, volné dílo); načte se, až když se mapa ukáže |
| `js/tymove.js` | jen pro přihlášené: level a série docházky, osobní cíl, anonymní hodnocení tréninku, výzva k fotkám po závodě, statistika jako obrázek do stories, sázky o krásňáky a zkušební sestava (ta je teď schovaná, nevede na ni žádný odkaz) (kurzy a zůstatky počítá databáze) |
| `js/zive.js` | průběžné obnovování dat (nábor, zpětná vazba, pokuty, závody) bez restartu aplikace, otevření správného místa po klepnutí na upozornění pro správce, lišta „Je tu nová verze“ |
| `js/rozpis.js` | Rozpis sezóny v jedné tabulce, tisk a ukládání do Excelu |
| `css/zaklad.css`, `css/vzhled.css`, `css/svetly.css` | základní vzhled, tmavý vzhled a světlý režim |
| `nastroje/sestav.mjs` | spustí se sám při nasazení na Vercelu: spojí a zmenší soubory do složky `b/`, aby se web načítal rychle. Ve zdrojích se nic nemění |
| `sw.js` | rychlejší opakované otevření, otevření bez signálu, upozornění a číslo na ikoně aplikace |
| `vercel.json` | nastavení nasazení a zmenšování fotek |
| `config.js` | adresa a veřejný klíč databáze Supabase – **neměnit** |
| `api/kalendar.js` | kalendář do mobilu (adresa `/api/kalendar`) |
| `js/zabava.js`, `css/zabava.css` | záložka 🎉 Zábava a hovadiny (hry, kvízy, kartičky, maskot…); každá jde vypnout v „Co uvidí návštěvníci“ |
| `obrazky/` | znak obce (`erb.png`), náhled odkazu (`og.jpg`), fotka na stránce O nás (`onas.jpg`) |
| `obrazky/ikony/` | ikony webu na plochu telefonu a do prohlížeče |
| `obrazky/loga/` | loga partnerů, která web ukazuje |
| `obrazky/loga-partneru/` | originály log partnerů |
| `obrazky/ostatni/` | další obrázky, které web nepoužívá |
| `manifest.webmanifest` | nastavení „aplikace“ na ploše telefonu |
| `robots.txt`, `sitemap.xml` | pro vyhledávače (Google, Seznam) |
| `10a675f8141d2a61c21381627d742ae5.txt` | veřejný ověřovací soubor IndexNow (Seznam, Bing), není to tajný klíč |

---

[NAVOD.md](https://github.com/user-attachments/files/35834586/NAVOD.md)
# SDH Krásná – nasazení na Vercel

Soubory v této složce:
- `index.html` – celý web
- `config.js` – sem vložíte adresu a klíč ze Supabase
- `supabase.sql` – vytvoří databázi, oprávnění a nahraje všechna data
- `NAVOD.md` – tento návod (na web ho nahrávat nemusíte, ale nevadí to)

## 1. Supabase (databáze a přihlášení)
1. Na supabase.com → **New project**. Název třeba `sdh-krasna`, region **Central EU (Frankfurt)**, heslo k databázi si uložte.
2. Až se projekt vytvoří: **Authentication → Users → Add user → Create new user**. Zadejte svůj e-mail a heslo, zaškrtněte **Auto Confirm User**.
3. **Authentication → Sign In / Providers**: vypněte **Allow new users to sign up**, aby si účet nemohl založit nikdo cizí.
4. Otevřete `supabase.sql` v počítači, na řádku s `VAS@EMAIL.CZ` napište **stejný e-mail** jako v kroku 2.
5. V Supabase **SQL Editor → New query**, vložte celý obsah `supabase.sql` a dejte **Run**. Má skončit hláškou „Success“.
6. **Project Settings → API** (nebo **Data API / API Keys**): zkopírujte **Project URL** a **anon public** klíč (případně **publishable** klíč).

## 2. config.js
Otevřete `config.js` a nahraďte `https://DOPLNTE.supabase.co` adresou projektu a `DOPLNTE_ANON_KLIC` klíčem. Nikdy sem nedávejte klíč **service_role** / **secret**.

## 3. GitHub
1. github.com → **New repository**, název `sdh-krasna`, **Public** nebo **Private**, vytvořit.
2. **uploading an existing file** → přetáhněte `index.html` a `config.js` (můžete i `NAVOD.md`). **Nenahrávejte `supabase.sql`**, obsahuje data a e-mail. → **Commit changes**.

## 4. Vercel
1. vercel.com → **Add New → Project** → vyberte repozitář `sdh-krasna` → **Import**.
2. Framework Preset: **Other**, nic dalšího neměňte → **Deploy**.
3. Za chvíli dostanete adresu typu `sdh-krasna.vercel.app`. Tu můžete dát do bia na Instagramu.

## 5. Kontrola
- Web otevřený bez přihlášení: vidíte závody, ale žádná tlačítka pro úpravy.
- Vpravo nahoře **🔒 Přihlásit** → e-mail a heslo z kroku 1.2 → má se objevit **🔓 Odhlásit** a tlačítka pro zápis.
- Když se ukáže **⚠️ Bez práv**, e-mail v tabulce `admins` se neshoduje s přihlašovacím. Opravte ho v Supabase → **Table Editor → admins**.

## Úpravy později
- **Obsah** (závody, hráči, odznaky, náklady) měníte přímo na webu po přihlášení.
- **Vzhled a funkce**: pošlete Claudovi požadavek, změny nahraje do repozitáře. Vercel web sestaví a obnoví sám, když se sestavení nepovede, zůstane předchozí verze. Data v Supabase zůstanou.
- **Záloha**: na Dashboardu tlačítko 💾 stáhne všechna data do souboru.
