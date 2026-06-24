export const SEED_EMAIL_DOMAIN = 'seed.matcha.local';
export const SEED_PASSWORD = 'Seed1234!';

export const TAGS = [
  'chiens',
  'chats',
  'randonnee',
  'promenade',
  'adoption',
  'sport',
  'cinema',
  'musique',
  'voyage',
  'cuisine',
  'lecture',
  'nature',
  'yoga',
  'photo',
  'fitness',
  'cafe',
  'plage',
  'montagne',
  'agility',
  'dressage',
];

export const FIRST_NAMES_MALE = [
  'Lucas', 'Hugo', 'Louis', 'Gabriel', 'Arthur', 'Jules', 'Adam', 'Raphaël',
  'Paul', 'Nathan', 'Tom', 'Ethan', 'Noah', 'Théo', 'Maxime', 'Antoine',
  'Alexandre', 'Baptiste', 'Enzo', 'Léo',
];

export const FIRST_NAMES_FEMALE = [
  'Emma', 'Jade', 'Louise', 'Alice', 'Chloé', 'Léa', 'Manon', 'Camille',
  'Sarah', 'Inès', 'Zoé', 'Lina', 'Julia', 'Eva', 'Clara', 'Anna',
  'Rose', 'Mila', 'Lola', 'Juliette',
];

export const FIRST_NAMES_OTHER = [
  'Alex', 'Sam', 'Charlie', 'Robin', 'Noa', 'Sasha', 'Eden', 'Lou',
];

export const LAST_NAMES = [
  'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit',
  'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel',
  'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel',
  'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François',
];

export const BIOS = [
  'Passionné(e) par les balades avec mon chien, toujours partant(e) pour un nouveau parc.',
  'Deux chats à la maison et zéro journée sans câlins.',
  'Je cherche quelqu\'un qui aime les animaux autant que moi.',
  'Éducateur canin le week-end, câlins le soir.',
  'Nouveau dans le quartier, mon golden m\'aide à rencontrer du monde.',
  'Amoureux(se) des grands espaces et des petites pattes.',
  'Café, croquettes et longues promenades au parc.',
  'Mon chat est mon co-pilote, je cherche un humain compatible.',
  'Randonnée, agility et soirées jeux de société.',
  'Je crois aux rencontres sincères, humains et animaux confondus.',
  'Vétérinaire en devenir, beaucoup d\'amour à donner.',
  'Fan de photos de nos compagnons à quatre pattes.',
  'Adoption responsable, famille recomposée avec deux adorables rescapés.',
  'Toujours un sac de friandises dans la poche.',
  'La vie est plus belle avec un compagnon fidèle à mes côtés.',
];

export const LOCATIONS = [
  { city: 'Paris', neighborhood: 'Marais', lat: 48.8566, lng: 2.3522 },
  { city: 'Paris', neighborhood: 'Belleville', lat: 48.8722, lng: 2.3767 },
  { city: 'Paris', neighborhood: 'Montmartre', lat: 48.8867, lng: 2.3431 },
  { city: 'Gentilly', neighborhood: 'Centre', lat: 48.812, lng: 2.348 },
  { city: 'Ivry-sur-Seine', neighborhood: 'Ivry', lat: 48.815, lng: 2.384 },
  { city: 'Vincennes', neighborhood: 'Centre', lat: 48.847, lng: 2.439 },
  { city: 'Montreuil', neighborhood: 'Bas Montreuil', lat: 48.864, lng: 2.443 },
  { city: 'Boulogne-Billancourt', neighborhood: 'Centre', lat: 48.835, lng: 2.241 },
  { city: 'Saint-Denis', neighborhood: 'Centre', lat: 48.936, lng: 2.357 },
  { city: 'Créteil', neighborhood: 'Mont-Mesly', lat: 48.79, lng: 2.455 },
  { city: 'Versailles', neighborhood: 'Centre', lat: 48.804, lng: 2.12 },
  { city: 'Nanterre', neighborhood: 'Centre', lat: 48.892, lng: 2.207 },
];

export function pick(array) {
  return array[Math.floor(Math.random() * array.length)];
}

export function pickMany(array, min, max) {
  const count = min + Math.floor(Math.random() * (max - min + 1));
  const shuffled = [...array].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function randomBirthDate(minAge = 20, maxAge = 45) {
  const age = minAge + Math.floor(Math.random() * (maxAge - minAge + 1));
  const year = new Date().getFullYear() - age;
  const month = 1 + Math.floor(Math.random() * 12);
  const day = 1 + Math.floor(Math.random() * 28);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function jitterCoord(value, spread = 0.04) {
  return value + (Math.random() - 0.5) * spread;
}
