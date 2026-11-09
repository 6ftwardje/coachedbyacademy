-- Feedback for the five module exams, sourced from docs/exams/module-0*.md.
-- Each entry is matched against the original attempt snapshot.
-- Keep this version available when the live question bank changes.
create table public.exam_question_feedback (
  question_text text primary key,
  correct_option_text text not null,
  explanation text not null,
  feedback_by_option jsonb not null
);

alter table public.exam_question_feedback enable row level security;
revoke all on public.exam_question_feedback from public, anon, authenticated;

insert into public.exam_question_feedback (
  question_text, correct_option_text, explanation, feedback_by_option
) values
  (
    'Een coach kiest eerst de trainingsfrequentie en pas daarna de split. Welke redenering volgt de module?',
    'De realistisch haalbare weekfrequentie bepaalt welke spierverdeling uitvoerbaar is.',
    'Frequentie is het aantal krachttrainingen per week en vormt de basis voor een haalbare split in de context van de general population.',
    jsonb_build_object(
      'De split bepaalt hoeveel vrije dagen en vaste herstelblokken de cliënt in de volledige trainingsweek moet maken.', 'Draait oorzaak en gevolg om.',
      'De realistisch haalbare weekfrequentie bepaalt welke spierverdeling uitvoerbaar is.', null,
      'De gekozen compounds bepalen automatisch hoeveel sessies iemand nodig heeft.', 'Maakt oefenkeuze ten onrechte leidend.',
      'De duur van de macrocyclus bepaalt hoeveel dagen iemand wekelijks traint.', 'Verwart weekfrequentie met periodeduur.'
    )
  ),
  (
    'Welke beschrijving geeft de verhouding tussen macro- en mesocyclus het nauwkeurigst weer?',
    'Een macrocyclus draagt het overkoepelende doel en bevat kortere mesocycli met gerichte prikkels.',
    'De module gebruikt een macrocyclus van ongeveer twaalf weken, opgebouwd uit kortere mesocycli waarin volume en load bewust kunnen veranderen.',
    jsonb_build_object(
      'Een macrocyclus beschrijft één volledige sessie; een mesocyclus omvat vervolgens de volledige trainingsloopbaan van de cliënt.', 'Verwisselt de schaalniveaus.',
      'Beide cycli hebben dezelfde duur, maar gebruiken andere oefeningen.', 'Negeert het verschil in duur en functie.',
      'Een mesocyclus bepaalt de weeksplit; een macrocyclus bepaalt de sessievolgorde.', 'Verwart periodisering met programmastructuur.',
      'Een macrocyclus draagt het overkoepelende doel en bevat kortere mesocycli met gerichte prikkels.', null
    )
  ),
  (
    'Een cliënt kan twee keer per week trainen en is vrij op maandag, dinsdag en donderdag. Welke planning sluit het best aan bij de module?',
    'Full body op maandag en donderdag, met herstel tussen beide sessies.',
    'Bij twee trainingsdagen past een full-bodystructuur, met bij voorkeur ongeveer 48 uur tussen de sessies; maandag en donderdag respecteert beide principes.',
    jsonb_build_object(
      'Full body op maandag en donderdag, met herstel tussen beide sessies.', null,
      'Full body op maandag en dinsdag, zodat de trainingsprikkel gebundeld is.', 'Past de split toe maar negeert herstel.',
      'Upper op maandag en opnieuw upper op dinsdag, zonder lowersessie.', 'Dekt het lichaam onvolledig af.',
      'Lower op dinsdag en isolatie op donderdag, zonder uppersessie.', 'Vervangt full body door een onvolledige verdeling.'
    )
  ),
  (
    'Een cliënt kan vier dagen trainen en wil elke hoofdregio herhaald belasten. Welke basisstructuur past het best?',
    'Upper 1, lower 1, herstel, upper 2, lower 2.',
    'De module koppelt vier trainingsdagen aan een upper/lowerstructuur waarin beide regio’s terugkomen en herstel in de week wordt ingebouwd.',
    jsonb_build_object(
      'Vier full-bodysessies achter elkaar, met telkens dezelfde compounds.', 'Te veel opeenvolgende volledige belasting.',
      'Upper, upper, lower, lower, zonder rekening te houden met herstel.', 'Groepeert dezelfde regio onnodig.',
      'Upper 1, lower 1, herstel, upper 2, lower 2.', null,
      'Eén full body, gevolgd door drie sessies met alleen isolatie.', 'Laat compounds en structurele dekking los.'
    )
  ),
  (
    'Een coach combineert een upper- en lowerblueprint tot één full-bodysessie met beperkte tijd. Welke aanpassing volgt de module?',
    'De compounds uit upper en lower behouden en de onderste isolatiereeksen weglaten.',
    'Bij de combinatie naar full body blijven de compounds uit upper en lower de kern; de onderste C-reeksen met isolatie vallen weg.',
    jsonb_build_object(
      'De compounds uit beide blueprints schrappen en alleen de kortere isolatiereeksen voor upper en lower behouden.', 'Keert de prioriteit om.',
      'De compounds uit upper en lower behouden en de onderste isolatiereeksen weglaten.', null,
      'Alle oefeningen behouden en uitsluitend de rusttijden halveren.', 'Lost de inhoudelijke overbelasting niet op.',
      'Alle loweroefeningen schrappen en de volledige upperreeks behouden.', 'Maakt de sessie geen full body meer.'
    )
  ),
  (
    'Een beginnende cliënt kan de barpositie van een front squat nog niet comfortabel aannemen. Welke keuze past bij het voorbeeld uit de module?',
    'Een goblet squat gebruiken als toegankelijkere squatvariant.',
    'De module noemt de goblet squat toegankelijker voor starters wanneer de barpositie van de front squat een beperking vormt.',
    jsonb_build_object(
      'De squatbeweging volledig vervangen door een armisolatie.', 'Verliest het bewegingspatroon.',
      'De front squat behouden en de techniekproblemen negeren.', 'Past de oefening niet aan de cliënt aan.',
      'De oefening uitstellen tot de cliënt een gevorderd schema volgt.', 'Maakt niveau in plaats van geschiktheid beslissend.',
      'Een goblet squat gebruiken als toegankelijkere squatvariant.', null
    )
  ),
  (
    'Een coach geeft een zware compound en een isolatieoefening exact dezelfde lage rep range en loadlogica. Welke correctie sluit aan bij de module?',
    'De compound zwaarder en lager in reps programmeren, en isolatie niet automatisch dezelfde logica geven.',
    'De module koppelt lagere reps aan zwaardere belasting bij compounds en waarschuwt dat isolatie niet dezelfde rep- en intensiteitslogica krijgt.',
    jsonb_build_object(
      'De compound zwaarder en lager in reps programmeren, en isolatie niet automatisch dezelfde logica geven.', null,
      'Beide oefeningen lichter maken en de rep range verder gelijk houden.', 'Behoudt precies de fout die wordt getest.',
      'De isolatie zwaarder maken dan de compound om de sessie te balanceren.', 'Keert de trainingsprioriteit om.',
      'Rep ranges verwijderen en alleen het aantal oefeningen noteren.', 'Laat essentieel load management weg.'
    )
  ),
  (
    'Een cliënt die normaal vier dagen traint, kan door een reis alleen maandag en dinsdag trainen. De coach plant twee identieke full-bodysessies. Wat is de belangrijkste afwijking van de module?',
    'De coach belast hetzelfde volledige lichaam opnieuw zonder de aanbevolen herstelruimte.',
    'De module noemt twee full-bodysessies op opeenvolgende dagen onlogisch doordat herstel van de eerste sessie de tweede beïnvloedt.',
    jsonb_build_object(
      'De coach gebruikt te weinig verschillende isolatieoefeningen in beide sessies.', 'Niet de centrale fout.',
      'De coach verandert tijdelijk de normale trainingsfrequentie van de cliënt.', 'Tijdelijke aanpassing kan nodig zijn.',
      'De coach belast hetzelfde volledige lichaam opnieuw zonder de aanbevolen herstelruimte.', null,
      'De coach gebruikt twee sessies binnen één kalenderweek.', 'Twee sessies zijn op zichzelf passend.'
    )
  ),
  (
    'Een coach vervangt elke week alle compounds om plateaus te voorkomen. Welke beoordeling past het best bij de module?',
    'Onjuist, omdat oefeningen voldoende consistent moeten blijven terwijl prikkel en intensiteit over fasen veranderen.',
    'De module zoekt consistentie in oefeningen, noemt ongeveer zes weken als bruikbare periode en varieert de prikkel via periodisering in plaats van wekelijkse willekeur.',
    jsonb_build_object(
      'Juist, want oefenherhaling verhindert elke nieuwe trainingsprikkel.', 'Maakt variatie absoluut.',
      'Juist, zolang de isolatieoefeningen gedurende twaalf weken gelijk blijven.', 'Verplaatst consistentie naar de verkeerde oefencategorie.',
      'Onjuist, omdat alleen extra trainingsdagen een plateau kunnen doorbreken.', 'Negeert periodisering.',
      'Onjuist, omdat oefeningen voldoende consistent moeten blijven terwijl prikkel en intensiteit over fasen veranderen.', null
    )
  ),
  (
    'Een twaalfwekenprogramma gebruikt elke week dezelfde oefeningen, sets, reps en gemiddelde intensiteit. Resultaten vlakken af. Wat is volgens de module de meest gerichte ingreep?',
    'De macrocyclus opdelen in mesocycli waarin volume en load bewust stijgen en dalen.',
    'Periodisering maakt het lange plan dynamisch door kortere fasen met verschillende volume- en loadprikkels binnen hetzelfde overkoepelende doel.',
    jsonb_build_object(
      'De volledige trainingssplit wekelijks willekeurig maken.', 'Willekeur is geen periodisering.',
      'De macrocyclus opdelen in mesocycli waarin volume en load bewust stijgen en dalen.', null,
      'Alle assistance-oefeningen definitief verwijderen uit iedere sessie.', 'Is geen algemene oplossing voor plateau.',
      'De trainingsfrequentie verhogen zonder de belastingsopbouw te wijzigen.', 'Meer sessies zonder andere prikkel mist de oorzaak.'
    )
  ),
  (
    'Welke situatie is een voorbeeld van NEAT en niet van geplande training, BMR of TEF?',
    'Doorheen de werkdag extra stappen zetten en vaker de trap nemen.',
    'NEAT is dagelijkse beweging buiten sport, zoals stappen, fietsen en kleine bewegingen tijdens de dag.',
    jsonb_build_object(
      'Na iedere maaltijd extra energie gebruiken om het opgenomen voedsel te verteren en verder te verwerken.', 'Dit is TEF.',
      'Een geplande krachttraining van zestig minuten uitvoeren.', 'Dit is geplande sport.',
      'Doorheen de werkdag extra stappen zetten en vaker de trap nemen.', null,
      'In rust energie gebruiken voor de basisfuncties van het lichaam.', 'Dit is BMR.'
    )
  ),
  (
    'Hoe moet een coach de uitkomst van Harris-Benedict met activiteitsfactor gebruiken?',
    'Als een startschatting die aan het gewichtsverloop en de context wordt getoetst.',
    'De formule schat BMR en daarna TDEE, maar de module benadrukt dat de praktijk kan afwijken en bijsturing nodig blijft.',
    jsonb_build_object(
      'Als een startschatting die aan het gewichtsverloop en de context wordt getoetst.', null,
      'Als een exacte onderhoudswaarde die voor de hele begeleiding vastligt.', 'Maakt een schatting absoluut.',
      'Als een vervanging voor het opvolgen van inname en lichaamsgewicht.', 'Schrapt noodzakelijke feedback.',
      'Als een berekening die alleen bij wedstrijdatleten bruikbaar is.', 'Beperkt de methode zonder basis in de module.'
    )
  ),
  (
    'Een berekening plaatst een cliënt in een deficit, maar het gemiddelde gewicht verandert niet. Welke volgende stap sluit het best aan bij de module?',
    'De praktijkrespons en context beoordelen en de calorie-inname zo nodig bijsturen.',
    'Het berekende target is een startpunt; het effect op de weegschaal en de context bepalen of het feitelijke deficit voldoende is.',
    jsonb_build_object(
      'Het berekende getal behouden omdat formules betrouwbaarder zijn dan de weegschaal.', 'Negeert praktijkfeedback.',
      'Onmiddellijk alle koolhydraten schrappen zonder de totale inname te bekijken.', 'Verengt energiebalans tot één macro.',
      'Het doel wijzigen van vetverlies naar spieropbouw zonder overleg.', 'Wijzigt het cliëntdoel zonder reden.',
      'De praktijkrespons en context beoordelen en de calorie-inname zo nodig bijsturen.', null
    )
  ),
  (
    'Een cliënt traint drie keer per week maar beweegt op werkdagen nauwelijks. Welke interventie volgt het accent van de module het meest direct?',
    'Dagelijkse stappen en kleine bewegingsmomenten verhogen naast de bestaande training.',
    'De module benadrukt NEAT omdat dagelijkse beweging een belangrijke component van het totale verbruik is en sport slechts een deel vormt.',
    jsonb_build_object(
      'Alle aandacht richten op langere krachttrainingen en de beperkte beweging buiten sport negeren.', 'Onderschat NEAT.',
      'Dagelijkse stappen en kleine bewegingsmomenten verhogen naast de bestaande training.', null,
      'De eiwitinname verlagen om het energieverbruik te verhogen.', 'Verwisselt inname en verbruik.',
      'TEF vervangen door een extra wekelijkse sportsessie.', 'TEF is geen activiteit die vervangen wordt.'
    )
  ),
  (
    'Een cliënt volgt thuis nauwkeurig een voedingsschema, maar kan dit tijdens een reis niet wegen of tracken. Welke tijdelijke aanpak noemt de module passend?',
    'Werken met richtlijnen of swaps die in de reissituatie uitvoerbaar zijn.',
    'De module onderscheidt schema, tracking, richtlijnen en swaps en noemt richtlijnen bruikbaar wanneer reizen exact volgen moeilijk maakt.',
    jsonb_build_object(
      'Het traject pauzeren tot exact wegen opnieuw mogelijk is.', 'Maakt flexibiliteit onmogelijk.',
      'De cliënt zonder enige structuur laten eten omdat tracking ontbreekt.', 'Laat alle coachingstructuur los.',
      'Werken met richtlijnen of swaps die in de reissituatie uitvoerbaar zijn.', null,
      'Het normale schema behouden en afwijkingen als gebrek aan eerlijkheid behandelen.', 'Negeert haalbaarheid.'
    )
  ),
  (
    'Een coach heeft het caloriedoel bepaald en bouwt nu de macroverdeling op. Welke controle sluit het best aan bij de module?',
    'Voldoende proteïne en vet bewaken en koolhydraten afstemmen op doel en activiteit.',
    'Proteïne en vet krijgen een functionele ondergrens/prioriteit; koolhydraten variëren met doel en activiteit, en gram per kilogram blijft een controle naast percentages.',
    jsonb_build_object(
      'Alle calorieën eerst aan koolhydraten toewijzen en de rest gelijk verdelen.', 'Negeert proteïne en vet.',
      'Alleen percentages gebruiken; gram per kilogram hoeft niet gecontroleerd te worden.', 'Mist de controle die de module expliciet noemt.',
      'Vetten zo laag mogelijk zetten zodat meer calorieën naar proteïne kunnen.', 'Kan vetten ongunstig laag maken.',
      'Voldoende proteïne en vet bewaken en koolhydraten afstemmen op doel en activiteit.', null
    )
  ),
  (
    'Twee cliënten willen vet verliezen, maar één heeft een veel zwaardere werk- en trainingsweek. Hoe past de coach deficitlogica volgens de module toe?',
    'Het percentage afstemmen op doel en levensstijl en daarna de praktische respons opvolgen.',
    'De grootte van deficit of surplus hangt af van doel en levensstijl en moet via de praktijkrespons worden geëvalueerd.',
    jsonb_build_object(
      'Voor beiden hetzelfde maximale percentage gebruiken om vergelijking mogelijk te maken.', 'Maakt individualisering onmogelijk.',
      'Het percentage afstemmen op doel en levensstijl en daarna de praktische respons opvolgen.', null,
      'Alleen de actiefste cliënt een surplus geven omdat die meer verbruikt.', 'Verwart hoger verbruik met een opbouwdoel.',
      'Geen caloriedoel gebruiken zolang beide cliënten een ander activiteitsniveau hebben.', 'Verschil in activiteit is juist input voor de schatting.'
    )
  ),
  (
    'Een cliënt zegt het berekende caloriedoel exact te volgen, maar het verwachte gewichtsverloop blijft uit. Welke conclusie is het meest verantwoord binnen de module?',
    'De theoretische schatting of de feitelijke uitvoering kan afwijken; opvolging moet bepalen wat wordt aangepast.',
    'De module presenteert berekening als startpunt en vraagt eerlijkheid, context en schaalrespons mee te nemen voordat targets worden aangepast.',
    jsonb_build_object(
      'De energiebalans is voor deze cliënt niet van toepassing.', 'Verwerpt het kernprincipe.',
      'De Harris-Benedictformule bewijst dat de weegschaal onbetrouwbaar is.', 'Geeft theorie voorrang zonder toetsing.',
      'De theoretische schatting of de feitelijke uitvoering kan afwijken; opvolging moet bepalen wat wordt aangepast.', null,
      'De macropercentages moeten gelijk blijven en alleen het aantal maaltijden moet stijgen.', 'Maaltijdfrequentie lost de kern niet automatisch op.'
    )
  ),
  (
    'Een coach kiest voor iedere cliënt standaard een volledig uitgeschreven voedingsschema omdat dit maximale controle geeft. Wat ontbreekt in die redenering?',
    'De strategie moet ook passen bij eerlijkheid, haalbaarheid en context van de cliënt.',
    'Controle is een voordeel van een schema, maar de module biedt meerdere strategieën en maakt geschiktheid afhankelijk van de persoon en situatie.',
    jsonb_build_object(
      'Een schema bevat nooit calorie- of macro-informatie.', 'Feitelijk onjuist.',
      'Tracking is volgens de module altijd nauwkeuriger dan ieder schema.', 'Maakt een niet-bestaande absolute rangorde.',
      'Richtlijnen mogen alleen bij een surplus worden gebruikt.', 'Verzint een beperking.',
      'De strategie moet ook passen bij eerlijkheid, haalbaarheid en context van de cliënt.', null
    )
  ),
  (
    'Een macroverdeling telt exact op tot 100%, maar levert voor de cliënt weinig proteïne en zeer weinig vet. Welke beoordeling past bij de module?',
    'De verdeling is onvoldoende beoordeeld; percentages moeten ook aan gram per kilogram en functies worden getoetst.',
    'De module noemt percentages zoals 30/40/30, maar vraagt daarnaast proteïne en vet in gram per kilogram en hun functies te bewaken.',
    jsonb_build_object(
      'De verdeling is onvoldoende beoordeeld; percentages moeten ook aan gram per kilogram en functies worden getoetst.', null,
      'De verdeling is correct omdat iedere som van 100% nutritioneel in balans is.', 'Verwart optellen met geschiktheid.',
      'De verdeling is alleen fout wanneer koolhydraten minder dan de helft innemen.', 'Introduceert een niet-onderbouwde koolhydraatregel.',
      'De verdeling wordt correct zodra het aantal eetmomenten wordt verdubbeld.', 'Maaltijdfrequentie herstelt de macroverhouding niet.'
    )
  ),
  (
    'Waarom laat de module een coach eerst een businessblueprint opbouwen?',
    'Om ideeën, sterktes, doelgroep, aanbod en acties in één werkbare structuur te verbinden.',
    'De blueprint brengt de bouwstenen van de business samen zodat kennis en passie kunnen worden omgezet in gerichte keuzes en acties.',
    jsonb_build_object(
      'Om ideeën, sterktes, doelgroep, aanbod en acties in één werkbare structuur te verbinden.', null,
      'Om een definitief merk- en businessplan vast te leggen dat tijdens de latere groei niet meer mag veranderen.', 'Maakt de blueprint onterecht statisch.',
      'Om de nood aan echte gesprekken en markfeedback volledig weg te nemen.', 'Structuur vervangt uitvoering niet.',
      'Om uitsluitend prijzen te vergelijken met die van andere coaches.', 'Verengt het instrument tot prijsvergelijking.'
    )
  ),
  (
    'Welke omschrijving van personal brand sluit het best aan bij de module?',
    'Wat mensen voelen, denken en verwachten door je waarden, verhaal, energie en communicatie.',
    'De module stelt expliciet dat personal brand breder is dan logo of feed en gaat over de verwachting die jouw aanwezigheid oproept.',
    jsonb_build_object(
      'De vaste combinatie van logo, kleuren, lettertypes en visuele templates die op alle sociale media terugkomt.', 'Verengt het tot vormgeving.',
      'Het aantal volgers dat een coach via consistente posts verzamelt.', 'Verwart bereik met merkbetekenis.',
      'Wat mensen voelen, denken en verwachten door je waarden, verhaal, energie en communicatie.', null,
      'De lijst van diensten en prijzen die op een website staat.', 'Aanbod is slechts één mogelijk onderdeel.'
    )
  ),
  (
    'Een coach post dagelijks over willekeurige onderwerpen en vindt moeilijk een herkenbare lijn. Welke ingreep past bij de module?',
    'Terugkerende contentthema’s kiezen die zijn sterktes, doelgroep en transformaties zichtbaar maken.',
    'Content buckets zijn terugkerende thema’s die consistente zichtbaarheid verbinden met personal brand en positionering.',
    jsonb_build_object(
      'Op meer platforms nog vaker posten, zodat de hogere frequentie het ontbreken van een inhoudelijke lijn compenseert.', 'Vergroot bereik zonder de inhoudelijke fout op te lossen.',
      'Terugkerende contentthema’s kiezen die zijn sterktes, doelgroep en transformaties zichtbaar maken.', null,
      'Alleen prijspromoties posten zodat het aanbod centraal staat.', 'Verengt content tot verkoop.',
      'Stoppen met persoonlijke communicatie en alleen oefeningen tonen.', 'Laat belangrijke merkcomponenten weg.'
    )
  ),
  (
    'Een coach wil groeien maar krijgt weinig energie van veel vaste één-op-éénuren. Welke vraag moet volgens de module vóór verdere groei centraal staan?',
    'Welke cliënt en welk begeleidingsmodel passen bij de werkweek die ik werkelijk wil bouwen?',
    'De module waarschuwt dat groei op papier een business kan opleveren die niet bij de coach past; cliënttype en model moeten aansluiten op de gewenste werkweek.',
    jsonb_build_object(
      'Welke cliënt en welk begeleidingsmodel passen bij de werkweek die ik werkelijk wil bouwen?', null,
      'Hoe kan ik zoveel mogelijk verschillende cliënttypes tegelijk aannemen zonder mijn werkweek vooraf te begrenzen?', 'Vergroot juist de mismatch.',
      'Welke prijs kan ik kopiëren zonder mijn eigen capaciteit te berekenen?', 'Negeert capaciteit en eigen context.',
      'Hoe kan ik iedere aanvraag accepteren zonder selectie of pakketkeuze?', 'Schrapt bewuste positionering.'
    )
  ),
  (
    'Een prospect hoort alleen: ‘Ik doe coaching en maak schema’s.’ Welke verbetering volgt de module?',
    'Een beperkt aantal pakketten tonen met doelgroep, inhoud en passend probleem per traject.',
    'De module adviseert een beperkt aantal duidelijke pakketten zodat de cliënt begrijpt wat hij krijgt en welke optie bij zijn situatie past.',
    jsonb_build_object(
      'Meer vaktermen toevoegen zonder het traject concreter te maken.', 'Complexiteit is geen duidelijkheid.',
      'De prijs weglaten en vijf vergelijkbare opties uitgebreid naast elkaar zetten zodat de prospect zelf alle verschillen afweegt.', 'Te veel opties vergroten twijfel.',
      'Wachten tot de prospect zelf bedenkt welke begeleiding mogelijk is.', 'Legt de coachrol bij de prospect.',
      'Een beperkt aantal pakketten tonen met doelgroep, inhoud en passend probleem per traject.', null
    )
  ),
  (
    'Een prospect vraagt meteen naar de prijs, maar doel, context en pijnpunten zijn nog onbekend. Welke reactie past bij de salesflow?',
    'Eerst gerichte vragen stellen en daarna pas het passende pakket en de investering kaderen.',
    'Information Gathering gaat vooraf aan de pitch zodat de coach doelen, pijn, context en mogelijke bezwaren begrijpt en passend kan adviseren.',
    jsonb_build_object(
      'Onmiddellijk de goedkoopste prijs sturen om weerstand te voorkomen.', 'Pitcht vóór diagnose.',
      'Eerst gerichte vragen stellen en daarna pas het passende pakket en de investering kaderen.', null,
      'Alle beschikbare pakketten sturen en de prospect zelf laten filteren.', 'Ontwijkt de coachende filterrol.',
      'Het gesprek beëindigen omdat een prijsvraag gebrek aan commitment toont.', 'Interpreteert een vraag onnodig defensief.'
    )
  ),
  (
    'Na een grondige intake zijn twee pakketten mogelijk, maar één sluit duidelijk beter aan. Wat doet de coach volgens de module?',
    'Het best passende pakket aanbevelen en uitleggen waarom het aansluit.',
    'De coach is de filter en gebruikt de verzamelde informatie om niet zomaar opties te dumpen, maar een passend pakket voor te stellen.',
    jsonb_build_object(
      'Alle vijf mogelijke opties opsommen en geen richting geven.', 'Creëert keuzelast.',
      'Altijd het duurste pakket adviseren, los van de informatie.', 'Negeert passendheid.',
      'Het best passende pakket aanbevelen en uitleggen waarom het aansluit.', null,
      'Alleen de prijs noemen en de inhoud pas na betaling bespreken.', 'Onthoudt noodzakelijke beslisinformatie.'
    )
  ),
  (
    'Een coach geeft na twee minuten een uitgebreide pitch. De prospect zegt: ‘Ik moet erover nadenken.’ Welke eerdere stap is waarschijnlijk onvoldoende uitgevoerd volgens de module?',
    'De coach heeft doelen, pijnpunten, context en twijfel onvoldoende onderzocht.',
    'Een sterke pitch volgt op Information Gathering; zonder die informatie mist de pitch aansluiting en blijven bezwaren of onzekerheid onontdekt.',
    jsonb_build_object(
      'De coach heeft te weinig content buckets gebruikt tijdens het gesprek.', 'Contentplanning hoort niet bij deze gespreksdiagnose.',
      'De coach heeft zijn juridische ondernemingsvorm niet toegelicht.', 'Niet relevant voor de behoefteanalyse.',
      'De coach heeft te weinig pakketten tegelijk aangeboden.', 'Meer opties lossen gebrek aan inzicht niet op.',
      'De coach heeft doelen, pijnpunten, context en twijfel onvoldoende onderzocht.', null
    )
  ),
  (
    'Een prospect zegt dat het traject duur voelt. Welke reactie past het best bij de module?',
    'Onderzoeken welke twijfel of zekerheid achter het bezwaar zit en daarop reageren.',
    'De module behandelt bezwaren als twijfels die om meer begrip en zekerheid kunnen vragen; eerst onderzoeken voorkomt een defensieve of automatische reactie.',
    jsonb_build_object(
      'Het bezwaar negeren en de betalingslink opnieuw sturen.', 'Bouwt geen begrip op.',
      'De prospect overtuigen dat prijs nooit een geldig bezwaar is.', 'Wordt defensief en absoluut.',
      'Onderzoeken welke twijfel of zekerheid achter het bezwaar zit en daarop reageren.', null,
      'Onmiddellijk korting geven voordat duidelijk is wat de twijfel betekent.', 'Reageert vóór diagnose.'
    )
  ),
  (
    'Een coach trekt veel vrijblijvende aanvragen aan die zelden bij zijn pakketten passen. Welke combinatie pakt volgens de module het fundament het best aan?',
    'Sterktes en ideale cliënt aanscherpen, content daarop richten en vóór de pitch beter kwalificeren.',
    'De module verbindt blueprint, personal brand, ideale cliënt, duidelijk aanbod en Information Gathering tot één lijn; mismatch ontstaat vaak vóór de closing.',
    jsonb_build_object(
      'De doelgroep breder maken en vaker dezelfde generieke pitch gebruiken.', 'Vergroot de vaagheid.',
      'Alle content vervangen door kortingen en de intake inkorten.', 'Vermindert positionering en diagnose.',
      'Meer pakketten toevoegen zodat voor iedereen iets beschikbaar is.', 'Vergroot keuzelast.',
      'Sterktes en ideale cliënt aanscherpen, content daarop richten en vóór de pitch beter kwalificeren.', null
    )
  ),
  (
    'Wanneer gaat begeleiding volgens de module verder dan alleen personal training?',
    'Wanneer de coach training, voeding, gedrag, doelen en relatie in samenhang begeleidt.',
    'Coaching creëert blijvende meerwaarde door meer dan de uitvoering van een sessie of schema te begeleiden.',
    jsonb_build_object(
      'Wanneer iedere sessie meer oefeningen, technische correcties en trainingsprikkels bevat dan de voorgaande sessie.', 'Meer volume maakt de begeleiding niet breder.',
      'Wanneer de coach training, voeding, gedrag, doelen en relatie in samenhang begeleidt.', null,
      'Wanneer de coach uitsluitend buiten de trainingsuren contact opneemt.', 'Contactmoment alleen is niet bepalend.',
      'Wanneer technische correcties worden vervangen door motiverende slogans.', 'Techniek en relatie zijn geen tegenstelling.'
    )
  ),
  (
    'Welke uitspraak beschrijft het verschil tussen een doel en een commitment het best?',
    'Een doel beschrijft de richting; een commitment vertaalt die richting naar een besluit en concrete actie.',
    'De module gebruikt het doel als richtpunt en commitment als besluit waarop gedrag en integriteit kunnen worden opgevolgd.',
    jsonb_build_object(
      'Een doel beschrijft de richting; een commitment vertaalt die richting naar een besluit en concrete actie.', null,
      'Een doel is de bindende afspraak met de coach; een commitment blijft een persoonlijke wens die nog geen concrete actie vereist.', 'Keert de betekenis om.',
      'Een commitment komt uitsluitend van de coach; een doel uitsluitend van de cliënt.', 'Negeert gezamenlijk eigenaarschap.',
      'Beide betekenen inhoudelijk hetzelfde, maar commitment klinkt in een coachingsgesprek motiverender.', 'Wist het functionele onderscheid uit.'
    )
  ),
  (
    'Een cliënt startte voor vetverlies, maar noemt na maanden vooral stress, slaap en energie als zorgen. Welke coachactie past het best?',
    'Opnieuw vragen wat het huidige doel is, waarom dit telt en de aanpak daarop afstemmen.',
    'Doelen en motivaties zijn dynamisch; de coach moet ze doorheen het traject opnieuw bevragen om relevant te blijven.',
    jsonb_build_object(
      'Het oorspronkelijke vetverliesdoel en de volledige intake-aanpak behouden omdat doelen na de start van een traject vaststaan.', 'Behandelt het doel als statisch.',
      'Alleen het trainingsvolume verhogen zodat vetverlies weer centraal komt.', 'Reageert technisch zonder diagnose.',
      'Het traject afsluiten omdat de cliënt niet langer consistent is.', 'Verwart verandering met falen.',
      'Opnieuw vragen wat het huidige doel is, waarom dit telt en de aanpak daarop afstemmen.', null
    )
  ),
  (
    'Een cliënt wil minder alcohol drinken en vraagt om opvolging. Welke aanpak weerspiegelt accountability uit de module?',
    'Een duidelijke commitment afspreken en er als betekenisvolle relatie op terugkomen.',
    'Accountability betekent dat de cliënt verantwoording wíl afleggen binnen de relatie; dit wordt gedragen door commitment, niet door politiewerk.',
    jsonb_build_object(
      'Dagelijks alle keuzes controleren, iedere afwijking registreren en daar onmiddellijk een vaste consequentie aan koppelen.', 'Maakt de coach controlerend.',
      'De keuze volledig loslaten omdat verantwoordelijkheid alleen bij de cliënt ligt.', 'Verwijdert de relatie uit accountability.',
      'Een duidelijke commitment afspreken en er als betekenisvolle relatie op terugkomen.', null,
      'Alleen extra voedingskennis sturen zonder het gedrag te bespreken.', 'Kennisoverdracht alleen is een oppervlakkiger niveau.'
    )
  ),
  (
    'Een nieuwe cliënt reageert sterk op uitleg en wil begrijpen waarom oefeningen werken, maar haakt af bij losse humor. Wat doet de coach?',
    'Via kennis en relevante uitleg verbinden en blijven observeren wat respons geeft.',
    'Connectiestijl verschilt per cliënt en kan onder meer via kennis, humor, interesses of emotionele steun verlopen.',
    jsonb_build_object(
      'Meer humor gebruiken zodat de cliënt geleidelijk aan de vaste connectiestijl van de coach went.', 'Stemt niet af op de waargenomen respons.',
      'De uitleg beperken en alleen het schema laten spreken.', 'Verwijdert een werkzame verbinding.',
      'Iedere sessie dezelfde connectiestijl gebruiken als bij andere cliënten.', 'Negeert individualisering.',
      'Via kennis en relevante uitleg verbinden en blijven observeren wat respons geeft.', null
    )
  ),
  (
    'Een cliënt verliest bij een squat het gevoel van druk over de volledige voet. Welke cue past bij de module?',
    'Vraag de cliënt de druk over de volledige voet te voelen en de grond weg te duwen.',
    'De module gebruikt proprioceptieve en metaforische cues om techniek te vertalen naar wat een cliënt moet voelen en controleren.',
    jsonb_build_object(
      'Vraag de cliënt de druk over de volledige voet te voelen en de grond weg te duwen.', null,
      'Noem alleen de anatomische naam van alle betrokken spieren.', 'Kennis benoemen is niet automatisch bruikbare feedback.',
      'Verhoog onmiddellijk het gewicht zodat de fout duidelijker wordt.', 'Vergroot het probleem zonder cue.',
      'Wacht tot na de sessie en stuur uitsluitend een geschreven schema.', 'Mist het relevante leermoment.'
    )
  ),
  (
    'Een cliënt komt om 6.00 uur vermoeid binnen na een slechte nacht. Welke houding volgt de thermostaatmetafoor?',
    'Voorbereid de sfeer en standaard dragen, terwijl je de toestand van de cliënt blijft meenemen.',
    'De coach bepaalt als thermostaat de sfeer, energie en professionele standaard; dat sluit observeren en afstemmen niet uit.',
    jsonb_build_object(
      'De lage energie spiegelen zodat de cliënt zich begrepen voelt.', 'Maakt de coach thermometer in plaats van thermostaat.',
      'Voorbereid de sfeer en standaard dragen, terwijl je de toestand van de cliënt blijft meenemen.', null,
      'De sessie zonder gesprek exact uitvoeren zoals op papier staat.', 'Negeert de actuele toestand.',
      'De cliënt verantwoordelijk maken voor de energie van de volledige sessie.', 'Draagt de leiderschapsrol over.'
    )
  ),
  (
    'Een cliënt voert een afgesproken plan herhaaldelijk niet uit. Welke eerste analyse past het best bij de module?',
    'Onderzoek of doel, bereidheid, ondersteuning en plan nog passen vóór je alleen de cliënt verantwoordelijk stelt.',
    'De module vraagt de coach eerst te onderzoeken hoe de aanpak, ondersteuning en aansluiting beter kunnen voordat falen volledig bij de cliënt wordt gelegd.',
    jsonb_build_object(
      'De cliënt mist discipline; hetzelfde plan moet strenger worden opgelegd.', 'Reduceert het probleem tot karakter.',
      'Het doel zonder overleg schrappen omdat de uitvoering herhaaldelijk ontbreekt.', 'Neemt een beslissing zonder herbevraging.',
      'Onderzoek of doel, bereidheid, ondersteuning en plan nog passen vóór je alleen de cliënt verantwoordelijk stelt.', null,
      'Technische kennis ontbreekt altijd en moet eerst met meer informatie worden aangevuld.', 'Kennis is niet altijd de bottleneck.'
    )
  ),
  (
    'Een coach maakt perfecte schema’s en corrigeert techniek, maar bespreekt nooit motivatie, commitments of gedrag. Op welk probleem wijst de module?',
    'De coach blijft vooral op kennisoverdracht en feedback, zonder diepere accountability en connectie.',
    'Schema’s en techniek zijn waardevol, maar de levels lopen verder via accountability, commitment en connecting state.',
    jsonb_build_object(
      'De coach gebruikt te weinig verschillende oefenvarianten.', 'Oefenvariatie is niet de kern.',
      'De coach blijft vooral op kennisoverdracht en feedback, zonder diepere accountability en connectie.', null,
      'De coach bouwt te veel authentieke connectie en te weinig afstand.', 'Het scenario vermeldt juist geen diepe connectie.',
      'De coach behandelt de cliënt al op het diepste niveau van coaching.', 'Keert de analyse om.'
    )
  ),
  (
    'Tijdens een sessie blijkt slaap de bottleneck achter terugkerende uitval, terwijl de techniek goed is. Welke keuze past bij impactgericht leiderschap?',
    'De slaapbottleneck gericht bevragen en een relevante commitment helpen formuleren.',
    'De module vraagt per sessie naar de meest waardevolle interventie; die kan een vraag of initiatief rond een leefstijl-bottleneck zijn in plaats van meer training.',
    jsonb_build_object(
      'Toch extra technische cues geven omdat de sessie daarvoor betaald is.', 'Negeert de echte bottleneck.',
      'Een extra set toevoegen om de beschikbare tijd volledig te benutten.', 'Meer werk is niet automatisch meer impact.',
      'Het onderwerp vermijden omdat slaap buiten training valt.', 'Verengt coaching tot training.',
      'De slaapbottleneck gericht bevragen en een relevante commitment helpen formuleren.', null
    )
  ),
  (
    'Waarom behandelt de module offer creation, lead generation, appointment setting en sales mastery in deze volgorde?',
    'Omdat elke stap de noodzakelijke input voor de volgende stap oplevert.',
    'Een sterk aanbod maakt gerichte leads mogelijk, gesprekken zetten leads om naar calls en sales sluit gekwalificeerde calls; de stappen bouwen op elkaar voort.',
    jsonb_build_object(
      'Omdat elke stap de noodzakelijke input voor de volgende stap oplevert.', null,
      'Omdat de vier stappen administratief verschillen en in de praktijk los van elkaar uitgevoerd kunnen worden.', 'Negeert de inhoudelijke afhankelijkheid.',
      'Omdat sales mastery moet starten voordat een aanbod bestaat.', 'Keert de volgorde om.',
      'Omdat lead generation pas zinvol is nadat alle calls zijn gevoerd.', 'Maakt lead generation onmogelijk.'
    )
  ),
  (
    'Welke eigenschap maakt gratis content volgens de module tot een sterke lead magnet?',
    'Ze lost een klein specifiek probleem volledig genoeg op om waarde te laten ervaren.',
    'Een lead magnet is een complete oplossing voor een klein probleem en vormt een waardevolle eerste shift richting het betaalde aanbod.',
    jsonb_build_object(
      'Ze beschrijft zoveel mogelijk problemen van de volledige doelgroep zonder één concreet resultaat volledig af te ronden.', 'Breedte vervangt geen concrete oplossing.',
      'Ze lost een klein specifiek probleem volledig genoeg op om waarde te laten ervaren.', null,
      'Ze geeft alleen een kortingscode voor het betaalde traject.', 'Korting is geen probleemoplossing.',
      'Ze bevat de volledige betaalde begeleiding zonder volgende stap.', 'Wist de rol van het betaalde aanbod uit.'
    )
  ),
  (
    'Een coach biedt ‘fitnesscoaching voor iedereen’ aan en is nergens de voor de hand liggende keuze. Wat is de meest directe verbetering?',
    'Een specifieke doelgroep, context, uitkomst en methode in het aanbod verbinden.',
    'Offer creation en Blue Ocean vragen specificiteit: voor wie, welk resultaat en via welke methode, zodat de coach minder vervangbaar wordt.',
    jsonb_build_object(
      'De prijs verlagen zodat het algemene aanbod toch opvalt.', 'Concurreert op prijs zonder positionering.',
      'Meer methodes toevoegen zonder de brede doelgroep of de algemene uitkomst te wijzigen.', 'Meer details lossen doelgroepvaagheid niet op.',
      'Een specifieke doelgroep, context, uitkomst en methode in het aanbod verbinden.', null,
      'Het aanbod behouden en alleen vaker dezelfde boodschap posten.', 'Vergroot volume zonder relevantie.'
    )
  ),
  (
    'Een coach voor drukke ondernemers verkoopt duurzame voedingscoaching. Welke lead magnet sluit het best aan bij de modulelogica?',
    'Een korte praktische oplossing voor één voedingsprobleem van drukke ondernemers die naar verdere coaching opent.',
    'De lead magnet moet een klein relevant probleem van dezelfde niche oplossen en de stap naar het betaalde aanbod logisch kleiner maken.',
    jsonb_build_object(
      'Een algemene verzameling met honderd fitness- en voedingsweetjes die voor iedere mogelijke doelgroep bedoeld is.', 'Te breed en niet doelgroepgericht.',
      'Een gratis kennismaking zonder concrete uitkomst of voorbereiding.', 'Levert geen kleine oplossing.',
      'Een volledig willekeurig trainingsschema voor gevorderde bodybuilders.', 'Mismatcht niche en aanbod.',
      'Een korte praktische oplossing voor één voedingsprobleem van drukke ondernemers die naar verdere coaching opent.', null
    )
  ),
  (
    'Een startende coach heeft een helder aanbod maar nog geen leads of advertentiedata. Welke aanpak benadrukt de module eerst?',
    'Organisch zichtbaar worden, relevante mensen benaderen en consequent opvolgen.',
    'Voor de eerste klanten legt de module nadruk op organische posts, outreach, DM’s en opvolging voordat advertenties centraal staan.',
    jsonb_build_object(
      'Organisch zichtbaar worden, relevante mensen benaderen en consequent opvolgen.', null,
      'Wachten tot de niche vanzelf via zoekmachines binnenkomt.', 'Is passief en levert geen gesprekken.',
      'Direct in advertenties investeren en persoonlijke gesprekken en opvolging voorlopig uitstellen.', 'Slaat organische validatie en conversie over.',
      'Het aanbod opnieuw bouwen zonder het ooit met mensen te testen.', 'Blijft plannen zonder marktcontact.'
    )
  ),
  (
    'Een lead reageert op een post en vertelt kort over een probleem. Wat is volgens de module de beste volgende stap?',
    'Een open vraag stellen, luisteren en de huidige en gewenste situatie verder begrijpen.',
    'Appointment setting bouwt eerst verbinding en context op via open vragen en stilte, en beweegt daarna op het juiste moment naar een call.',
    jsonb_build_object(
      'Meteen het volledige aanbod en de prijs in één bericht sturen.', 'Pitcht te vroeg.',
      'Een open vraag stellen, luisteren en de huidige en gewenste situatie verder begrijpen.', null,
      'Direct een calllink sturen zonder te weten of de persoon past.', 'Slaat kwalificatie over.',
      'Alleen extra gratis informatie sturen en nooit richting gesprek bewegen.', 'Vermijdt de noodzakelijke vervolgstap.'
    )
  ),
  (
    'In een call kent de coach de huidige situatie en het gewenste resultaat. Welke stap maakt de nood aan begeleiding vervolgens concreet?',
    'Het verschil en de obstakels tussen huidige en gewenste situatie onderzoeken.',
    'De gap is het verschil tussen de huidige en gewenste situatie; dit maakt helder wat ontbreekt voordat het medicijn of de pitch wordt aangeboden.',
    jsonb_build_object(
      'De prijs noemen voordat de obstakels zijn besproken.', 'Komt te vroeg in de flow.',
      'De lead opnieuw dezelfde beginsituatie laten beschrijven.', 'Voegt geen nieuwe diagnose toe.',
      'Het verschil en de obstakels tussen huidige en gewenste situatie onderzoeken.', null,
      'Onmiddellijk bezwaren weerleggen die nog niet zijn uitgesproken.', 'Behandelt hypothetische weerstand.'
    )
  ),
  (
    'Een coach stuurt elke nieuwe volger direct een aanbod en calllink. Er komen veel korte afwijzingen. Welke systeemsfout verklaart dit het best?',
    'De coach slaat verbinding en kwalificatie over en probeert appointment setting als closing te gebruiken.',
    'De module waarschuwt voor te vroeg, hard en snel pitchen; DM is bedoeld om vertrouwen en kwalificatie op te bouwen richting call.',
    jsonb_build_object(
      'De coach gebruikt te veel open vragen vóór de call.', 'Het scenario bevat juist geen vragen.',
      'De coach heeft de investering nog niet als prijs benoemd.', 'Prijswoordkeuze is niet de hoofdoorzaak.',
      'De coach lost in DM al te veel kleine problemen volledig op.', 'Het scenario geeft geen gratis coaching.',
      'De coach slaat verbinding en kwalificatie over en probeert appointment setting als closing te gebruiken.', null
    )
  ),
  (
    'Twee pitches zijn inhoudelijk correct. Welke pitch past beter bij identity selling?',
    '‘We koppelen de begeleiding aan de versie van jezelf die je wilt worden en de kloof die je nu tegenhoudt.’',
    'Identity selling verbindt het aanbod met de gewenste versie van de prospect en met pijn, droom en gap, niet alleen met deliverables.',
    jsonb_build_object(
      '‘Je krijgt twaalf schema’s, check-ins en toegang tot video’s.’', 'Verkoopt vooral onderdelen.',
      '‘Je krijgt dezelfde onderdelen als iedere andere cliënt in dit pakket.’', 'Maakt het aanbod generiek.',
      '‘We koppelen de begeleiding aan de versie van jezelf die je wilt worden en de kloof die je nu tegenhoudt.’', null,
      '‘We bespreken vooral de technische functies en vermijden je gewenste situatie.’', 'Vermijdt precies de identiteitslaag.'
    )
  ),
  (
    'Een coach noemt de investering en begint de stilte meteen op te vullen met korting en extra uitleg. Welke correctie volgt de module?',
    'De investering rustig laten staan, zwijgen en de prospect ruimte geven om te antwoorden.',
    'De module noemt de prijs een investering en vraagt de coach daarna de stilte niet meteen te breken, zodat een echte reactie en beslissing kan ontstaan.',
    jsonb_build_object(
      'De investering opnieuw als kost benoemen en sneller praten.', 'Verzwakt de professionele framing.',
      'De call terugbrengen naar lead generation en nieuwe posts bespreken.', 'Verlaat de salesfase.',
      'Een tweede pakket toevoegen voordat de prospect reageert.', 'Vergroot keuzelast vóór reactie.',
      'De investering rustig laten staan, zwijgen en de prospect ruimte geven om te antwoorden.', null
    )
  );

-- Use the shared module access predicate when available, with the current
-- platform rules as a fallback for databases without Free Start.
create function public.exam_attempt_module_access(p_student_id uuid, p_module_id bigint)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
begin
  if to_regprocedure('public.student_can_access_module(uuid,bigint)') is not null then
    return public.student_can_access_module(p_student_id, p_module_id);
  end if;

  return exists (
    select 1
    from public.modules m
    join public.students s on s.id = p_student_id
    left join lateral (
      select previous.id
      from public.modules previous
      where previous.is_published and previous.order_index < m.order_index
      order by previous.order_index desc
      limit 1
    ) previous on true
    where m.id = p_module_id and m.is_published
      and case when exists (
        select 1 from public.student_module_access grant_row where grant_row.student_id = s.id
      ) then exists (
        select 1 from public.student_module_access grant_row
        where grant_row.student_id = s.id and grant_row.module_id = m.id
      ) else s.access_level >= 2 or previous.id is null or exists (
        select 1 from public.exam_results r
        join public.exams e on e.id = r.exam_id
        where r.student_id = s.id and r.passed and e.is_published and e.module_id = previous.id
      ) end
  );
end;
$$;

revoke all on function public.exam_attempt_module_access(uuid, bigint) from public, anon, authenticated;

-- The start RPC uses this serializer, including when resuming a saved attempt.
create or replace function public.serialize_exam_attempt(p_attempt_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'attemptId', a.id, 'examId', a.exam_id, 'moduleId', a.module_id,
    'status', a.status, 'score', a.score, 'passed', a.passed,
    'totalQuestions', a.total_questions,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', aq.question_id,
        'questionText', aq.question_snapshot,
        'options', aq.options_snapshot
      ) order by aq.order_index)
      from public.exam_attempt_questions aq
      where aq.attempt_id = a.id
    ), '[]'::jsonb)
  )
  from public.exam_attempts a
  join public.students s on s.id = a.student_id
  where a.id = p_attempt_id
    and s.auth_user_id = auth.uid()
    and to_jsonb(s)->>'account_type' is distinct from 'free'
    and public.exam_attempt_module_access(s.id, a.module_id);
$$;

revoke all on function public.serialize_exam_attempt(uuid) from public, anon;
grant execute on function public.serialize_exam_attempt(uuid) to authenticated;

create function public.get_module_exam_review(
  p_module_id bigint,
  p_attempt_id uuid default null,
  p_include_answers boolean default true
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with reviewed_attempt as (
    select a.id, a.score, a.passed, a.correct_count, a.total_questions, e.title
    from public.exam_attempts a
    join public.students s on s.id = a.student_id
    join public.exams e on e.id = a.exam_id and e.module_id = a.module_id
    where a.module_id = p_module_id
      and e.is_published
      and s.auth_user_id = auth.uid()
      and to_jsonb(s)->>'account_type' is distinct from 'free'
      and public.exam_attempt_module_access(s.id, a.module_id)
      and a.status = 'submitted'
      and a.score is not null
      and a.passed is not null
      and (p_attempt_id is null or a.id = p_attempt_id)
    order by a.submitted_at desc nulls last, a.created_at desc, a.id desc
    limit 1
  )
  select jsonb_build_object(
    'attemptId', a.id,
    'examTitle', a.title,
    'score', a.score,
    'passed', a.passed,
    'correctCount', a.correct_count,
    'totalQuestions', a.total_questions,
    'questions', case when p_include_answers then coalesce((
      select jsonb_agg(jsonb_build_object(
        'position', aq.order_index,
        'questionText', aa.question_snapshot,
        'selectedOptionText', aa.selected_option_snapshot,
        'isCorrect', aa.is_correct,
        'correctOptionText', case when a.passed and not aa.is_correct
          then aa.correct_option_snapshot end,
        'feedback', case
          when aa.is_correct then coalesce(feedback.explanation, nullif(btrim(aq.explanation_snapshot), ''))
          else coalesce(
            feedback.feedback_by_option ->> aa.selected_option_snapshot,
            case when a.passed then nullif(btrim(aq.explanation_snapshot), '') end
          )
        end
      ) order by aq.order_index)
      from public.exam_attempt_answers aa
      join public.exam_attempt_questions aq using (attempt_id, question_id)
      left join public.exam_question_feedback feedback
        on feedback.question_text = aq.question_snapshot
        and feedback.correct_option_text = aq.correct_option_snapshot
        and array(
          select option_item.value ->> 'optionText'
          from jsonb_array_elements(aq.options_snapshot) as option_item
          order by 1
        ) = array(
          select jsonb_object_keys(feedback.feedback_by_option)
          order by 1
        )
      where aa.attempt_id = a.id
    ), '[]'::jsonb) end
  )
  from reviewed_attempt a;
$$;

revoke all on function public.get_module_exam_review(bigint, uuid, boolean) from public, anon;
grant execute on function public.get_module_exam_review(bigint, uuid, boolean) to authenticated;
