// Starting data. After the first run, the owner changes everything from the dashboard.
//
// OWNED: basics a tent house normally stocks. PRICES AND COUNTS ARE SAMPLES.
// The app shows a preview notice until the owner has corrected them.
// [name, Telugu name, category, rupees per day, sample stock, icon]
const OWNED = [
  ['Plastic chair', 'ప్లాస్టిక్ కుర్చీ', 'seating', 12, 800, 'chair'],
  ['Sofa set (3+1+1)', 'సోఫా సెట్ (3+1+1)', 'seating', 800, 6, 'sofa'],
  ['VIP cushioned chair', 'వీఐపీ కుషన్ కుర్చీ', 'seating', 40, 300, 'chair'],
  ['Bench (6-seater)', 'బెంచీ (6 మందికి)', 'seating', 60, 40, 'bench'],
  ['Stage chair', 'స్టేజ్ కుర్చీ', 'seating', 150, 12, 'throne'],
  ['Shamiana (20 × 20 ft)', 'షామియానా (20 × 20 అడుగులు)', 'tent', 1500, 10, 'tent'],
  ['Shamiana (30 × 30 ft)', 'షామియానా (30 × 30 అడుగులు)', 'tent', 3000, 10, 'tent'],
  ['Entrance gate decor', 'ముఖద్వారం అలంకరణ', 'decor', 3000, 4, 'gate'],
  ['Flower decoration', 'పూల అలంకరణ', 'decor', 8000, 4, 'flower'],
  ['Stage setup', 'స్టేజ్ ఏర్పాటు', 'stage', 6000, 3, 'stage'],
  ['Backdrop banner (10 × 8 ft)', 'బ్యాక్‌డ్రాప్ బ్యానర్ (10 × 8 అడుగులు)', 'stage', 1500, 5, 'banner'],
  ['Red carpet (10 ft roll)', 'రెడ్ కార్పెట్ (10 అడుగులు)', 'decor', 200, 20, 'carpet'],
  ['Round table (5-seater)', 'గుండ్రని టేబుల్ (5 మందికి)', 'dining', 120, 40, 'round'],
  ['Dining table (6-seater)', 'భోజన టేబుల్ (6 మందికి)', 'dining', 120, 60, 'table'],
  ['Steel plates (set of 10)', 'స్టీల్ ప్లేట్లు (10)', 'dining', 40, 100, 'plate'],
  ['Large serving vessel', 'పెద్ద వడ్డన పాత్ర', 'dining', 80, 40, 'pot'],
  ['Water drum (200 L)', 'నీళ్ల డ్రమ్ (200 లీ)', 'dining', 100, 20, 'drum'],
  ['Cooking gas stove', 'గ్యాస్ స్టవ్', 'dining', 200, 10, 'stove'],
  ['LED string lights (50 m)', 'ఎల్ఈడీ లైట్ల దండ (50 మీ)', 'lighting', 250, 30, 'string'],
  ['Halogen flood light', 'హాలోజన్ ఫ్లడ్ లైట్', 'lighting', 150, 20, 'flood'],
  ['Disco and DJ lights', 'డిస్కో, డీజే లైట్లు', 'lighting', 1500, 3, 'disco'],
  ['Canopy fairy lights', 'పందిరి ఫెయిరీ లైట్లు', 'lighting', 300, 20, 'string'],
  ['Solar lantern', 'సోలార్ లాంతరు', 'lighting', 60, 30, 'lantern'],
  ['Generator (5 KVA)', 'జనరేటర్ (5 KVA)', 'power', 1500, 3, 'power'],
  ['Generator (10 KVA)', 'జనరేటర్ (10 KVA)', 'power', 2500, 2, 'power'],
  ['Extension boards (set of 5)', 'ఎక్స్‌టెన్షన్ బోర్డులు (5)', 'power', 100, 10, 'plug'],
  ['Sound system (basic)', 'సౌండ్ సిస్టమ్ (బేసిక్)', 'music', 2500, 3, 'speaker'],
  ['DJ sound system', 'డీజే సౌండ్ సిస్టమ్', 'music', 8000, 2, 'speaker'],
  ['Microphone set', 'మైక్ సెట్', 'music', 500, 5, 'mic'],
  ['Projector and screen', 'ప్రొజెక్టర్, స్క్రీన్', 'photo', 2000, 2, 'screen'],
  ['Welcome banner (10 × 4 ft)', 'స్వాగత బ్యానర్ (10 × 4 అడుగులు)', 'invites', 500, 5, 'banner'],
  ['Parking cones (set of 10)', 'పార్కింగ్ కోన్లు (10)', 'staff', 100, 8, 'cone'],
  ['Large waste bin', 'పెద్ద చెత్త డబ్బా', 'staff', 50, 30, 'bin'],
  ['Security barrier', 'సెక్యూరిటీ బారికేడ్', 'staff', 80, 30, 'barrier'],
];

// WISHLIST: everything else a wedding planner offers. No price or stock is invented:
// each starts as "on request" until the owner buys it or finds a supplier.
// [name, Telugu name, icon, 'event' when charged once and not per day]
const WISHLIST = {
  tent: [
    ['German hangar tent', 'జర్మన్ హ్యాంగర్ టెంట్', 'tent'],
    ['Waterproof pandal', 'వాటర్‌ప్రూఫ్ పందిరి', 'tent'],
    ['Traditional coconut-leaf pandiri', 'కొబ్బరి ఆకుల పందిరి', 'tent', 'event'],
    ['Pagoda tent', 'పగోడా టెంట్', 'tent'],
    ['Ceiling cloth draping', 'సీలింగ్ క్లాత్ డ్రేపింగ్', 'tent', 'event'],
    ['Side walls and partitions', 'సైడ్ వాల్స్, పార్టిషన్లు', 'tent'],
    ['Raised wooden platform', 'చెక్క ప్లాట్‌ఫామ్', 'stage'],
    ['Floor mats and green carpet', 'నేల మ్యాట్లు, గ్రీన్ కార్పెట్', 'carpet'],
    ['Changing room tent', 'దుస్తులు మార్చుకునే టెంట్', 'tent'],
    ['Portable toilet', 'పోర్టబుల్ టాయిలెట్', 'bin'],
  ],
  stage: [
    ['Wedding mandap (traditional)', 'కళ్యాణ మండపం (సంప్రదాయ)', 'mandap', 'event'],
    ['Wedding mandap (floral)', 'కళ్యాణ మండపం (పూలతో)', 'mandap', 'event'],
    ['Temple-style mandap', 'గుడి తరహా మండపం', 'mandap', 'event'],
    ['Four-pillar wooden mandap', 'నాలుగు స్తంభాల చెక్క మండపం', 'mandap', 'event'],
    ['Reception stage with backdrop', 'రిసెప్షన్ స్టేజ్, బ్యాక్‌డ్రాప్', 'stage', 'event'],
    ['LED wall', 'ఎల్ఈడీ వాల్', 'screen'],
    ['Revolving stage', 'తిరిగే స్టేజ్', 'stage', 'event'],
    ['Varmala lift or platform', 'వరమాల ప్లాట్‌ఫామ్', 'stage', 'event'],
    ['Name board of the couple', 'వధూవరుల పేర్ల బోర్డు', 'banner', 'event'],
    ['Stage steps and railing', 'స్టేజ్ మెట్లు, రెయిలింగ్', 'stage'],
  ],
  decor: [
    ['Marigold garlands', 'బంతిపూల తోరణాలు', 'flower', 'event'],
    ['Mango-leaf thoranam', 'మామిడి తోరణం', 'flower', 'event'],
    ['Banana-tree entrance', 'అరటి చెట్ల ద్వారం', 'gate', 'event'],
    ['Jasmine and rose curtain', 'మల్లె, గులాబీ పూల తెర', 'flower', 'event'],
    ['Haldi function decor', 'హల్దీ అలంకరణ', 'flower', 'event'],
    ['Mehendi function decor', 'మెహందీ అలంకరణ', 'flower', 'event'],
    ['Sangeet function decor', 'సంగీత్ అలంకరణ', 'disco', 'event'],
    ['Balloon decoration', 'బెలూన్ అలంకరణ', 'balloon', 'event'],
    ['Walkway pillars', 'నడక దారి స్తంభాలు', 'gate'],
    ['Table centrepieces', 'టేబుల్ అలంకరణ', 'flower'],
    ['Photo booth and selfie corner', 'ఫోటో బూత్, సెల్ఫీ కార్నర్', 'camera', 'event'],
    ['Rangoli and muggu artist', 'ముగ్గులు వేసే కళాకారులు', 'flower', 'event'],
    ['House decoration', 'ఇంటి అలంకరణ', 'gate', 'event'],
    ['First-night room decoration', 'శోభనం గది అలంకరణ', 'flower', 'event'],
    ['Wedding car decoration', 'పెళ్లి కారు అలంకరణ', 'car', 'event'],
    ['Decorative umbrellas', 'అలంకరణ గొడుగులు', 'balloon'],
    ['Water fountain', 'వాటర్ ఫౌంటెన్', 'drum'],
  ],
  seating: [
    ['Bride and groom throne', 'వధూవరుల సింహాసనం', 'throne'],
    ['Maharaja sofa', 'మహారాజా సోఫా', 'sofa'],
    ['Chiavari (Tiffany) chair', 'టిఫానీ కుర్చీ', 'chair'],
    ['Banquet chair with cover', 'కవర్‌తో బాంక్వెట్ కుర్చీ', 'chair'],
    ['Chair covers and bows', 'కుర్చీ కవర్లు, రిబ్బన్లు', 'chair'],
    ['Wedding swing (jhoola)', 'పెళ్లి ఊయల', 'throne'],
    ['Floor mattresses and bolsters', 'పరుపులు, దిండ్లు', 'sofa'],
    ['Low wooden stools (peetalu)', 'పెళ్లి పీటలు', 'bench'],
    ['Centre table', 'సెంటర్ టేబుల్', 'table'],
  ],
  dining: [
    ['Buffet counter', 'బఫే కౌంటర్', 'table'],
    ['Chafing dish', 'చాఫింగ్ డిష్', 'pot'],
    ['Table cloths and frills', 'టేబుల్ క్లాత్‌లు, ఫ్రిల్స్', 'table'],
    ['Melamine dinner plates (set of 10)', 'మెలమైన్ ప్లేట్లు (10)', 'plate'],
    ['Glasses and spoons (set of 10)', 'గ్లాసులు, స్పూన్లు (10)', 'plate'],
    ['Banana leaves (100)', 'అరటి ఆకులు (100)', 'leaf', 'event'],
    ['Large cooking vessels', 'పెద్ద వంట పాత్రలు', 'pot'],
    ['Drinking water cans (20 L)', 'తాగునీటి క్యాన్లు (20 లీ)', 'drum', 'event'],
    ['Water tanker', 'వాటర్ ట్యాంకర్', 'truck', 'event'],
    ['Hand-wash station', 'చేతులు కడిగే స్టేషన్', 'drum'],
    ['Deep freezer', 'డీప్ ఫ్రీజర్', 'cool'],
  ],
  catering: [
    ['Vegetarian meal (per plate)', 'శాకాహార భోజనం (ఒక ప్లేట్)', 'plate', 'event'],
    ['Non-vegetarian meal (per plate)', 'మాంసాహార భోజనం (ఒక ప్లేట్)', 'plate', 'event'],
    ['Breakfast and tiffin (per plate)', 'టిఫిన్ (ఒక ప్లేట్)', 'plate', 'event'],
    ['Hyderabadi biryani (per plate)', 'హైదరాబాదీ బిర్యానీ (ఒక ప్లేట్)', 'pot', 'event'],
    ['Cooks and helpers team', 'వంటవాళ్లు, సహాయకులు', 'people'],
    ['Serving staff', 'వడ్డించే సిబ్బంది', 'people'],
    ['Welcome drinks counter', 'వెల్‌కమ్ డ్రింక్స్ కౌంటర్', 'cup', 'event'],
    ['Tea and coffee counter', 'టీ, కాఫీ కౌంటర్', 'cup', 'event'],
    ['Chaat and live counter', 'చాట్, లైవ్ కౌంటర్', 'stove', 'event'],
    ['Ice cream counter', 'ఐస్‌క్రీమ్ కౌంటర్', 'cup', 'event'],
    ['Paan counter', 'పాన్ కౌంటర్', 'leaf', 'event'],
    ['Sweets and savouries', 'స్వీట్లు, పిండివంటలు', 'gift', 'event'],
    ['Wedding or birthday cake', 'కేక్', 'cake', 'event'],
  ],
  lighting: [
    ['House serial lighting', 'ఇంటికి సీరియల్ లైట్లు', 'string'],
    ['LED par lights', 'ఎల్ఈడీ పార్ లైట్లు', 'flood'],
    ['Moving head lights', 'మూవింగ్ హెడ్ లైట్లు', 'flood'],
    ['Chandelier', 'షాండ్లియర్', 'lantern'],
    ['Lighting arch for the street', 'వీధి లైటింగ్ ఆర్చ్', 'gate'],
    ['Spotlight for couple entry', 'వధూవరుల ఎంట్రీ స్పాట్‌లైట్', 'flood', 'event'],
    ['Traditional brass lamps', 'ఇత్తడి దీపాలు', 'lamp'],
    ['Truss for lights', 'లైట్ల ట్రస్', 'gate'],
  ],
  power: [
    ['Generator (25 KVA)', 'జనరేటర్ (25 KVA)', 'power'],
    ['Silent generator (62 KVA)', 'సైలెంట్ జనరేటర్ (62 KVA)', 'power'],
    ['Pedestal fan', 'స్టాండ్ ఫ్యాన్', 'cool'],
    ['Air cooler', 'ఎయిర్ కూలర్', 'cool'],
    ['Mist fan', 'మిస్ట్ ఫ్యాన్', 'cool'],
    ['Portable air conditioner', 'పోర్టబుల్ ఏసీ', 'cool'],
    ['Electrician on duty', 'ఎలక్ట్రీషియన్', 'people'],
  ],
  music: [
    ['Nadaswaram and dolu (mangala vadyam)', 'నాదస్వరం, డోలు (మంగళ వాయిద్యం)', 'music', 'event'],
    ['Band baja', 'బ్యాండ్ బాజా', 'music', 'event'],
    ['Teenmaar dappu team', 'తీన్మార్ డప్పులు', 'music', 'event'],
    ['Punjabi dhol', 'పంజాబీ ఢోల్', 'music', 'event'],
    ['DJ artist', 'డీజే ఆర్టిస్ట్', 'disco', 'event'],
    ['Live orchestra', 'లైవ్ ఆర్కెస్ట్రా', 'music', 'event'],
    ['Classical dancers', 'శాస్త్రీయ నృత్య కళాకారులు', 'people', 'event'],
    ['Sangeet choreographer', 'సంగీత్ కొరియోగ్రాఫర్', 'people', 'event'],
    ['Anchor or host', 'యాంకర్', 'mic', 'event'],
    ['Dance floor', 'డ్యాన్స్ ఫ్లోర్', 'disco'],
    ['Magician or kids entertainer', 'మెజీషియన్, పిల్లల వినోదం', 'balloon', 'event'],
    ['Cold pyro and sparklers', 'కోల్డ్ పైరో', 'sparkle', 'event'],
    ['Low-fog entry', 'పొగ మంచు ఎంట్రీ', 'sparkle', 'event'],
    ['Confetti and flower shower', 'కాన్ఫెట్టీ, పూల వర్షం', 'sparkle', 'event'],
    ['Fireworks show', 'బాణసంచా ప్రదర్శన', 'sparkle', 'event'],
  ],
  photo: [
    ['Traditional photography', 'సంప్రదాయ ఫోటోగ్రఫీ', 'camera'],
    ['Candid photography', 'క్యాండిడ్ ఫోటోగ్రఫీ', 'camera'],
    ['Videography', 'వీడియోగ్రఫీ', 'camera'],
    ['Cinematic wedding film', 'సినిమాటిక్ పెళ్లి వీడియో', 'camera', 'event'],
    ['Drone coverage', 'డ్రోన్ కవరేజ్', 'camera'],
    ['Pre-wedding shoot', 'ప్రీ-వెడ్డింగ్ షూట్', 'camera', 'event'],
    ['Wedding album', 'పెళ్లి ఆల్బమ్', 'card', 'event'],
    ['Live streaming', 'లైవ్ స్ట్రీమింగ్', 'screen', 'event'],
    ['360° video booth', '360° వీడియో బూత్', 'camera', 'event'],
    ['Instant photo prints', 'తక్షణ ఫోటో ప్రింట్లు', 'camera', 'event'],
  ],
  rituals: [
    ['Purohit (priest)', 'పురోహితులు', 'people', 'event'],
    ['Complete pooja samagri kit', 'పూజా సామగ్రి కిట్', 'lamp', 'event'],
    ['Homam kund set', 'హోమ గుండం సెట్', 'fire', 'event'],
    ['Kalasham set', 'కలశం సెట్', 'pot', 'event'],
    ['Talambralu', 'తలంబ్రాలు', 'pot', 'event'],
    ['Jeelakarra bellam set', 'జీలకర్ర బెల్లం సెట్', 'pot', 'event'],
    ['Addu tera (curtain)', 'అడ్డు తెర', 'banner', 'event'],
    ['Bride and groom garlands', 'పెళ్లి దండలు', 'flower', 'event'],
    ['Basikam pair', 'బాసికాలు', 'flower', 'event'],
    ['Coconut decoration', 'కొబ్బరి బొండాల అలంకరణ', 'flower', 'event'],
    ['Haldi ceremony set', 'పసుపు వేడుక సెట్', 'pot', 'event'],
    ['Bride entry basket (gampa)', 'పెళ్లికూతురి గంప', 'gift', 'event'],
    ['Decorated ritual trays', 'అలంకరించిన పళ్లేలు', 'plate', 'event'],
  ],
  couple: [
    ['Bridal makeup', 'పెళ్లికూతురి మేకప్', 'brush', 'event'],
    ['Groom makeup and styling', 'పెళ్లికొడుకు మేకప్', 'brush', 'event'],
    ['Family makeup and hair', 'కుటుంబ సభ్యుల మేకప్, హెయిర్', 'brush', 'event'],
    ['Bridal mehendi', 'పెళ్లికూతురి మెహందీ', 'hand', 'event'],
    ['Mehendi for guests', 'అతిథులకు మెహందీ', 'hand', 'event'],
    ['Saree draping', 'చీర కట్టించడం', 'brush', 'event'],
    ['Bridal hair flowers (poola jada)', 'పూల జడ', 'flower', 'event'],
    ['Bridal jewellery rental', 'పెళ్లి నగలు అద్దెకు', 'ring'],
    ['Sherwani rental', 'షేర్వానీ అద్దెకు', 'ring'],
    ['Turbans for groom and guests', 'తలపాగాలు', 'ring', 'event'],
  ],
  invites: [
    ['Printed wedding cards', 'పెళ్లి కార్డులు', 'card', 'event'],
    ['Digital or video invitation', 'డిజిటల్, వీడియో ఆహ్వానం', 'screen', 'event'],
    ['Return gifts', 'రిటర్న్ గిఫ్ట్‌లు', 'gift', 'event'],
    ['Tamboolam bags', 'తాంబూలం సంచులు', 'gift', 'event'],
    ['Guest welcome kits', 'అతిథుల స్వాగత కిట్లు', 'gift', 'event'],
    ['Flex and name boards', 'ఫ్లెక్స్, పేరు బోర్డులు', 'banner', 'event'],
    ['Gift and guest-book table', 'గిఫ్ట్, గెస్ట్ బుక్ టేబుల్', 'table'],
  ],
  transport: [
    ['Decorated wedding car', 'అలంకరించిన పెళ్లి కారు', 'car'],
    ['Vintage or open-top car', 'వింటేజ్, ఓపెన్ టాప్ కారు', 'car', 'event'],
    ['Horse for baraat', 'బరాత్ గుర్రం', 'horse', 'event'],
    ['Horse chariot', 'గుర్రపు రథం', 'horse', 'event'],
    ['Palanquin (pallaki)', 'పల్లకి', 'throne', 'event'],
    ['Guest bus', 'అతిథుల బస్సు', 'truck'],
    ['Tempo traveller', 'టెంపో ట్రావెలర్', 'truck'],
    ['Cars with driver', 'డ్రైవర్‌తో కార్లు', 'car'],
    ['Goods vehicle', 'సామాను వాహనం', 'truck'],
  ],
  staff: [
    ['Event manager on the day', 'ఈవెంట్ మేనేజర్', 'people'],
    ['Welcome hostesses', 'స్వాగత బృందం', 'people'],
    ['Security guards', 'సెక్యూరిటీ గార్డులు', 'people'],
    ['Valet parking', 'వాలెట్ పార్కింగ్', 'car'],
    ['Cleaning team', 'శుభ్రపరిచే సిబ్బంది', 'bin'],
    ['First-aid and ambulance standby', 'ప్రథమ చికిత్స, అంబులెన్స్', 'truck'],
    ['Fire extinguisher', 'అగ్నిమాపక పరికరం', 'fire'],
    ['Function hall booking help', 'ఫంక్షన్ హాల్ బుకింగ్ సహాయం', 'gate', 'event'],
    ['Guest room booking help', 'అతిథుల గదుల బుకింగ్ సహాయం', 'gate', 'event'],
    ['Walkie-talkie set', 'వాకీ-టాకీ సెట్', 'mic'],
  ],
};

export const ITEMS = [
  ...OWNED.map(([name, name_te, cat, rate, stock, icon]) => ({ name, name_te, cat, rate, stock, icon, per: 'day', mode: 'stock' })),
  ...Object.entries(WISHLIST).flatMap(([cat, list]) => list.map(([name, name_te, icon, per = 'day']) => (
    { name, name_te, cat, rate: 0, stock: 0, icon, per, mode: 'request' }))),
];

export const CATEGORIES = ['tent', 'stage', 'decor', 'seating', 'dining', 'catering', 'lighting', 'power',
  'music', 'photo', 'rituals', 'couple', 'invites', 'transport', 'staff'];
export const OCCASIONS = ['wedding', 'reception', 'engagement', 'haldi', 'sangeet', 'housewarming', 'birthday', 'pooja'];

// Package recipes. Each line is [item name, amount, occasions].
// Amount: a number is a fixed count, '/50' means one for every 50 guests.
// Occasions: letters below; leave out to include the line everywhere.
const PARTY = ['reception', 'sangeet', 'birthday', 'engagement'];
const WED = ['wedding'];
const STAGED = ['wedding', 'reception', 'engagement', 'sangeet', 'birthday'];
const RITUAL = ['wedding', 'housewarming', 'pooja'];
const PACKAGE_TEXT = {
  silver: { name: 'Silver', name_te: 'సిల్వర్', desc: 'The essentials for a simple, comfortable event.', desc_te: 'సాధారణ వేడుకకు కావాల్సిన ముఖ్యమైనవి.' },
  gold: { name: 'Gold', name_te: 'గోల్డ్', desc: 'A decorated event with more comfort for your guests.', desc_te: 'అలంకరణతో, అతిథులకు మరింత సౌకర్యంగా.' },
  royal: { name: 'Royal', name_te: 'రాయల్', desc: 'Our fullest setup, for a grand celebration.', desc_te: 'ఘనమైన వేడుకకు మా పూర్తి ఏర్పాట్లు.' },
};
export const PACKAGES = [
  { id: 'silver', lines: [
    ['Plastic chair', '/1'], ['Shamiana (30 × 30 ft)', '/100'], ['Dining table (6-seater)', '/18'],
    ['Steel plates (set of 10)', '/10'], ['Large serving vessel', '/50'], ['Water drum (200 L)', '/100'],
    ['LED string lights (50 m)', '/100'], ['Halogen flood light', '/100'], ['Microphone set', 1], ['Large waste bin', '/75'],
  ] },
  { id: 'gold', lines: [
    ['Plastic chair', '/1.25'], ['VIP cushioned chair', '/5'], ['Sofa set (3+1+1)', 1], ['Shamiana (30 × 30 ft)', '/100'],
    ['Entrance gate decor', 1], ['Flower decoration', 1], ['Stage setup', 1, STAGED], ['Backdrop banner (10 × 8 ft)', 1],
    ['Red carpet (10 ft roll)', 3], ['Dining table (6-seater)', '/18'], ['Steel plates (set of 10)', '/10'],
    ['Large serving vessel', '/40'], ['Water drum (200 L)', '/100'], ['LED string lights (50 m)', '/75'],
    ['Halogen flood light', '/100'], ['Generator (5 KVA)', 1], ['Extension boards (set of 5)', 1],
    ['Sound system (basic)', 1], ['Microphone set', 1], ['Large waste bin', '/50'],
    ['Wedding mandap (traditional)', 1, WED], ['Traditional photography', 1], ['Purohit (priest)', 1, RITUAL],
  ] },
  { id: 'royal', lines: [
    ['Plastic chair', '/2'], ['VIP cushioned chair', '/2'], ['Sofa set (3+1+1)', 2], ['Stage chair', 2, STAGED],
    ['Shamiana (30 × 30 ft)', '/80'], ['Entrance gate decor', 2], ['Flower decoration', 2], ['Stage setup', 1, STAGED],
    ['Backdrop banner (10 × 8 ft)', 1], ['Red carpet (10 ft roll)', 6], ['Round table (5-seater)', '/25'],
    ['Dining table (6-seater)', '/18'], ['Steel plates (set of 10)', '/8'], ['Large serving vessel', '/35'],
    ['Water drum (200 L)', '/80'], ['LED string lights (50 m)', '/50'], ['Canopy fairy lights', '/50'],
    ['Halogen flood light', '/75'], ['Disco and DJ lights', 1, PARTY], ['Generator (10 KVA)', 1],
    ['Extension boards (set of 5)', 2], ['DJ sound system', 1, PARTY], ['Sound system (basic)', 1, ['wedding', 'haldi', 'housewarming', 'pooja']],
    ['Microphone set', 2], ['Welcome banner (10 × 4 ft)', 1], ['Parking cones (set of 10)', 1], ['Large waste bin', '/40'],
    ['Wedding mandap (floral)', 1, WED], ['Nadaswaram and dolu (mangala vadyam)', 1, RITUAL], ['Purohit (priest)', 1, RITUAL],
    ['Candid photography', 1], ['Videography', 1], ['Bridal makeup', 1, ['wedding', 'reception', 'engagement']],
    ['Bridal mehendi', 1, WED], ['Haldi function decor', 1, ['haldi']], ['Event manager on the day', 1],
  ] },
].map((p) => ({
  id: p.id,
  ...PACKAGE_TEXT[p.id],
  lines: p.lines.map(([name, amount, only]) => {
    const item = ITEMS.findIndex((i) => i.name === name) + 1;
    if (!item) throw new Error('Unknown item in package: ' + name);
    return { item, only, ...(typeof amount === 'string' ? { per: Number(amount.slice(1)) } : { qty: amount }) };
  }),
}));

const BUSINESS = {
  name: 'Lakshmi Weddings & Events', parent: 'Lakshmi Tent House', owner: 'K. Karnakar Reddy',
  address: 'Telephone Colony, Boduppal, Hyderabad, Telangana',
};

// Business terms. The owner can change these; each booking keeps the terms it was made with.
export const SETTINGS = {
  phone: '9494300987',
  upiId: '',
  reservePercent: 25, // paid to reserve the date
  secondPercent: 50, // paid before the event; the rest is due on the first event day
  secondDays: 7, // how many days before the event the second payment is due
  fullRefundDays: 30, // cancel this many days ahead: everything paid is refunded
  halfRefundDays: 15, // cancel this many days ahead: half is refunded; later, nothing
  holdHours: 48, // items stay held this long for an unpaid request or quote
  gapDays: 1, // days needed between two events to collect, clean and move items
  business: BUSINESS,
  packages: PACKAGES,
  accepting: true, // false pauses online requests
  samplePhotos: true, // false hides the sample photos; the owner's own photos always show
  notice: { en: '', te: '' }, // message across the top of the customer app
  offCats: [], // switched-off groups, occasions and packages are never sent to customers
  offOccasions: [],
  offPackages: [],
  closedDates: [], // days the shop takes no online bookings
  published: false, // false shows the "sample prices" preview notice
};
