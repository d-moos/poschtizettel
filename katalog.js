// Sections in walking order. The first four are fixed by the household; the rest matter less.
export const SECTIONS = {
  gemuese:   { name: 'Gemüse & Früchte',      where: 'Beim Gemüse und den Früchten.' },
  brot:      { name: 'Brot & Backwaren',      where: 'Im Brotregal.' },
  kuehl:     { name: 'Milch, Eier & Käse',    where: 'Im Kühlregal.' },
  fleisch:   { name: 'Fleisch & Fisch',       where: 'Im Kühlregal beim Fleisch oder an der Theke.' },
  vorrat:    { name: 'Vorrat',                where: 'In den Regalen mit den haltbaren Lebensmitteln.' },
  getraenke: { name: 'Getränke',              where: 'Bei den Getränken.' },
  tk:        { name: 'Tiefkühl',              where: 'In den Tiefkühltruhen.' },
  haushalt:  { name: 'Haushalt & Drogerie',   where: 'Bei Haushalt und Körperpflege.' },
  eigenes:   { name: 'Eigenes',               where: 'Dafür gibt es noch keinen Hinweis.' },
}
// One item per line: Name | other words people type, comma separated
const NAMES = {
  gemuese: `Rüebli|Karotten,Möhren
Lauch|Porree
Schnittlauch
Zwiebeln|Zwiebel
Knoblauch
Kartoffeln|Härdöpfel,Gschwellti
Tomaten|Tomate
Cherrytomaten
Gurke|Salatgurke
Peperoni|Paprika
Zucchetti|Zucchini
Aubergine
Broccoli|Brokkoli
Blumenkohl
Sellerie
Fenchel
Stangensellerie|Staudensellerie
Spinat
Kopfsalat|Salat
Eisbergsalat
Nüsslisalat|Feldsalat
Rucola
Champignons|Pilze
Kürbis
Randen|Rote Bete
Radiesli|Radieschen
Rosenkohl
Wirz|Wirsing
Süsskartoffeln
Mais
Ingwer
Peterli|Petersilie
Basilikum
Äpfel|Apfel
Birnen|Birne
Bananen|Banane
Orangen|Orange
Mandarinen|Mandarindli,Clementinen
Zitronen|Zitrone
Limetten
Trauben
Erdbeeren
Heidelbeeren
Himbeeren
Kiwi
Avocado
Mango
Ananas`,
  brot: `Ruchbrot|Brot
Zopf
Vollkornbrot
Toastbrot
Brötli|Brötchen,Weggli,Semmeli
Gipfeli|Croissant
Baguette
Wraps|Tortillas
Knäckebrot`,
  kuehl: `Milch
Hafermilch|Haferdrink
Vollrahm|Rahm,Schlagrahm,Schlagsahne,Sahne
Halbrahm
Saucen-Halbrahm|Saucenrahm,Kochsahne
Sauerrahm|Crème fraîche,Saure Sahne
Kaffeerahm
Eier|Ei,Eigelb,Eiweiss
Butter|Anke
Margarine
Joghurt|Jogurt,Naturejoghurt
Quark
Hüttenkäse|Cottage Cheese
Frischkäse|Philadelphia
Mascarpone
Mozzarella
Parmesan
Reibkäse|geriebener Käse
Gruyère|Greyerzer,Käse
Emmentaler
Appenzeller
Raclettekäse
Fonduemischung|Fondue
Feta
Blätterteig
Kuchenteig|Mürbeteig
Pizzateig
Frische Pasta|Ravioli,Tortellini
Tofu
Hummus`,
  fleisch: `Pouletbrust|Hähnchen,Poulet,Huhn
Hackfleisch|Ghackets
Rindfleisch|Steak,Entrecôte,Siedfleisch
Schweinsplätzli|Schnitzel,Plätzli
Geschnetzeltes|Gschnetzlets
Speckwürfeli|Speck
Schinken
Salami
Cervelat
Bratwurst
Wienerli
Aufschnitt
Lachs
Crevetten|Garnelen,Shrimps`,
  vorrat: `Hörnli|Teigwaren,Nudeln
Spaghetti
Penne
Reis
Risottoreis|Risotto
Couscous
Polenta
Linsen
Kichererbsen
Bouillon|Gemüsebouillon,Brühe
Mehl|Weissmehl
Maizena|Maisstärke,Speisestärke
Zucker
Puderzucker|Staubzucker
Salz
Pfeffer
Paprikapulver|edelsüsser Paprika
Zimt
Muskatnuss|Muskat
Currypulver|Curry
Italienische Kräuter|Oregano,Thymian,Rosmarin
Hefe
Backpulver
Vanillezucker
Olivenöl|Öl
Rapsöl|pflanzliches Öl,Sonnenblumenöl
Essig
Pelati|Dosentomaten,gehackte Tomaten
Tomatenpüree|Tomatenmark
Pesto
Senf
Sojasauce
Kokosmilch
Mayonnaise|Mayo
Ketchup
Thon|Thunfisch
Haferflocken
Müesli|Müsli
Konfitüre|Marmelade
Honig
Nutella
Erdnussbutter
Schokolade|Schoggi
Guetzli|Kekse
Chips
Nüsse|Baumnüsse,Walnüsse,Haselnüsse,Baumnusshälften
Mandeln
Sultaninen|Rosinen,Weinbeeren
Kaffee
Tee`,
  getraenke: `Mineralwasser|Wasser
Cola
Rivella
Eistee|Ice Tea
Orangensaft|Saft
Apfelsaft|Süssmost
Sirup
Bier
Weisswein|Wein
Rotwein
Prosecco`,
  tk: `Pommes frites|Pommes
Erbsen
Tiefkühlgemüse
Tiefkühlpizza|Pizza
Fischstäbli|Fischstäbchen
Glace|Eis,Glacé`,
  haushalt: `WC-Papier|Toilettenpapier
Haushaltspapier|Küchenrolle
Abfallsäcke|Müllsäcke,Güselsäcke
Abwaschmittel|Spülmittel
Geschirrspültabs|Tabs
Waschmittel
Alufolie
Backpapier
Frischhaltefolie
Shampoo
Duschgel
Zahnpasta
Seife
Deo
Taschentücher|Nastüechli
Katzenfutter`,
}
const WHERE = {
  'Rüebli': 'Beim Gemüse, offen oder im Beutel.', 'Lauch': 'Beim Gemüse, meist nahe bei Sellerie und Kohl.', 'Schnittlauch': 'Bei den frischen Kräutern, oft gekühlt neben dem Salat.',
  'Ruchbrot': 'Im Brotregal, meist nahe bei der Backstation.', 'Milch': 'Frische Milch im Kühlregal. UHT-Milch steht oft ungekühlt.', 'Vollrahm': 'Im Kühlregal, meist neben Halbrahm und Butter.',
  'Eier': 'Oft ungekühlt, in der Nähe der Milchprodukte.', 'Butter': 'Im Kühlregal, meist bei Rahm und Margarine.', 'Blätterteig': 'Im Kühlregal bei den Fertigteigen.',
  'Hörnli': 'Bei den Teigwaren, nahe bei Reis und Saucen.', 'Bouillon': 'Bei Suppen, Saucen und Gewürzen.', 'Weisswein': 'Im Weinregal bei den Getränken.',
}
export const CATALOGUE = Object.entries(NAMES).flatMap(([section, lines]) => lines.split('\n').map(line => {
  const [name, also = ''] = line.split('|')
  return { name, section, also: also ? also.split(',') : [], where: WHERE[name] || SECTIONS[section].where }
}))
