-- Coachedby Academy: titels en beschrijvingen voor alle 31 bestaande lessen.
-- Gebaseerd op de lokale knowledge base.
-- Uitvoeren in de Supabase SQL Editor van de juiste database.

with lesson_metadata (slug, title, description) as (
values
  -- Module 1: Training & Program Design
  ('les-1-2', 'Frequentie en doelgroep',
   'Leer hoe de trainingsfrequentie en het niveau van je cliënt de basis vormen van een haalbaar en effectief trainingsprogramma.'),
  ('les-2-2', 'De juiste trainingssplit kiezen',
   'Ontdek welke trainingssplit past bij twee, drie of vier trainingen per week en hoe je voldoende herstel tussen sessies bewaakt.'),
  ('les-3-2', 'De opbouw van een full-bodytraining',
   'Bouw een complete full-bodysessie op met toegankelijke compoundoefeningen, slimme bewegingspatronen en voldoende variatie.'),
  ('les-4-2', 'De upper-sessie: basisprincipes',
   'Leer een upper-sessie structureren rond horizontale en verticale duw- en trekbewegingen voor een evenwichtig bovenlichaam.'),
  ('les-5-2', 'De upper-sessie in de praktijk',
   'Pas oefenvolgorde, bewegingshoeken, grepen en antagonistische combinaties toe in een concreet upper-bodyschema.'),
  ('les-6', 'De lower-sessie: basisprincipes',
   'Stel een lower-sessie samen rond squat-, hinge- en unilaterale bewegingspatronen, afgestemd op het niveau van je cliënt.'),
  ('les-1-3', 'Lower-bodyvariatie en assistance-oefeningen',
   'Combineer compounds en assistance-oefeningen doelgericht om benen en heupen volledig te trainen zonder onnodige herhaling.'),
  ('les-8', 'Volume, sets en herhalingen bepalen',
   'Koppel passende sets en rep ranges aan compounds en isolatieoefeningen en creëer een logisch verloop binnen iedere sessie.'),
  ('les-9', 'Periodisering, cycli en intensiteit',
   'Werk met macro-, meso- en microcycli en stuur volume en intensiteit over meerdere weken bij om progressie te behouden en plateaus te vermijden.'),

  -- Module 2: Nutrition Plan Design & Protocols
  ('nutrition-01', 'Energiebalans en energieverbruik',
   'Begrijp hoe calorie-inname en energieverbruik samen de energiebalans bepalen, inclusief de rol van BMR, NEAT, training en het thermisch effect van voeding.'),
  ('nutrition-02', 'Macronutriënten, vezels en alcohol',
   'Leer hoeveel energie eiwitten, koolhydraten, vetten en alcohol leveren en welke functie ze hebben binnen een gezond en doelgericht voedingsplan.'),
  ('nutrition-03', 'Caloriebehoefte, deficit en surplus',
   'Bereken een startwaarde met de Harris-Benedictformule en leer calorieën bijsturen op basis van het doel, de activiteit en de evolutie van je cliënt.'),
  ('nutrition-04', 'Voedingsstrategieën voor verschillende cliënten',
   'Kies bewust tussen een voedingsschema, macrotracking, voedingsrichtlijnen en food swaps op basis van de ervaring, eerlijkheid en leefstijl van je cliënt.'),
  ('nutrition-05', 'Een voedingsschema en macroverdeling opbouwen',
   'Vertaal de caloriebehoefte naar een praktische verdeling van eiwitten, vetten en koolhydraten en bouw daarmee een haalbaar voedingsschema op.'),

  -- Module 3: How to Start & Stand Out
  ('van-passie-naar-business', 'Van passie naar business',
   'Breng je sterktes, visie en inspiratiebronnen in kaart en vertaal ze naar een duidelijke businessblueprint voor jouw coachingpraktijk.'),
  ('personal-brand-waarom-mensen-voor-jou-kiezen', 'Personal brand: waarom mensen voor jou kiezen',
   'Bouw een herkenbaar personal brand met heldere contentthema''s, zichtbare transformatie en een unieke positionering die bij jou past.'),
  ('je-perfecte-werkweek-en-je-ideale-client', 'Je perfecte werkweek en je ideale cliënt',
   'Ontwerp je ideale werkweek, bepaal met wie je het liefst werkt en maak je doelgroep concreet genoeg om gerichte keuzes te maken.'),
  ('salesmindset-verkopen-vanuit-vertrouwen', 'Salesmindset: verkopen vanuit vertrouwen',
   'Benader sales als een vorm van coaching: luister actief, stel de juiste vragen en presenteer je aanbod vanuit vertrouwen en oprechte meerwaarde.'),
  ('finance-fiscaliteit-en-je-groeiplan', 'Finance, fiscaliteit en je groeiplan',
   'Krijg grip op prijzen, kosten, omzet en de fiscale basis van je coachingbusiness en vertaal je ambities naar concrete actiepunten.'),

  -- Module 4: Leadership & Coaching Skills
  ('les-1-4', 'Van personal trainer naar coach',
   'Ontdek waarom coaching verder gaat dan schema''s en techniek en hoe je cliënten begeleidt naar blijvende verandering in gedrag en identiteit.'),
  ('les-2-4', 'Doelen en onderliggende motivatie',
   'Leer doelen voortdurend opnieuw bevragen, het diepere waarom blootleggen en commitments koppelen aan wat voor je cliënt echt belangrijk is.'),
  ('les-3-4', 'De verschillende levels van coaching',
   'Groei van kennisoverdracht naar accountability en transformatie door betere vragen te stellen en cliënten zelf verantwoordelijkheid te laten nemen.'),
  ('les-4-3', 'De fitness journey, retentie en connectie',
   'Begrijp waarom beginners extra begeleiding nodig hebben en stem je connectiestijl af om vertrouwen, motivatie en langdurige retentie op te bouwen.'),
  ('les-5-3', 'Effectief cueën en coachen tussen sets',
   'Gebruik proprioceptieve, externe en tactiele cues en benut de tijd tussen sets om gerichte observaties, feedback en coaching te geven.'),
  ('les-6-2', 'Wees de thermostaat',
   'Neem als coach verantwoordelijkheid voor de energie en kwaliteit van iedere sessie en handel met voorbereiding, eigenaarschap en integriteit.'),
  ('les-7', 'Impact, leiderschap en commitments',
   'Maak van iedere sessie een kans op echte impact door de juiste interventie te kiezen, afspraken op te volgen en zelf het voorbeeld te geven.'),

  -- Module 5: Scale Your Service
  ('les-1', 'Het vierstappen-acquisitiesysteem',
   'Maak kennis met het volledige systeem waarmee je een sterk aanbod bouwt, leads aantrekt, gesprekken omzet in calls en nieuwe cliënten sluit.'),
  ('les-2', 'Offer creation, niche en Blue Ocean',
   'Kies een specifieke niche en creëer met de Blue Ocean-strategie een aanbod waarvoor jij de meest voor de hand liggende keuze bent.'),
  ('les-3', 'Lead magnets en organische leadgeneratie',
   'Ontwikkel een waardevolle lead magnet die een klein probleem oplost en gebruik content en outreach om consequent gekwalificeerde leads aan te trekken.'),
  ('les-4', 'Appointment setting en DM-conversie',
   'Bouw via DM eerst verbinding en vertrouwen op, kwalificeer de lead met open vragen en stel pas daarna een passende call voor.'),
  ('les-5', 'Sales mastery en closing',
   'Structureer een salesgesprek rond de huidige situatie, gewenste identiteit en de kloof daartussen, en presenteer de investering helder en met vertrouwen.')
),
updated_lessons as (
  update public.lessons lesson
  set
    title = metadata.title,
    description = metadata.description,
    updated_at = now()
  from lesson_metadata metadata
  where lesson.slug = metadata.slug
  returning
    lesson.module_id,
    lesson.order_index,
    lesson.slug,
    lesson.title,
    lesson.description
)
-- Dezelfde zelfstandige query geeft alle bijgewerkte lessen terug.
select
  module.order_index as module_order,
  module.title as module_title,
  updated.order_index as lesson_order,
  updated.slug,
  updated.title,
  updated.description
from updated_lessons updated
join public.modules module on module.id = updated.module_id
order by module.order_index, updated.order_index;
