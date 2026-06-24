import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

const COMMON_WORDS = new Set([
  'password', 'welcome', 'hello', 'login', 'admin', 'user', 'qwerty',
  'letmein', 'monkey', 'dragon', 'master', 'sunshine', 'princess',
  'football', 'shadow', 'superman', 'batman', 'trustno1', 'iloveyou',
  'starwars', 'passw0rd', 'password1', '123456', '12345678', 'abc123',
  'computer', 'internet', 'secret', 'freedom', 'whatever', 'nothing',
  'access', 'flower', 'maggie', 'jordan', 'harley', 'ranger', 'buster',
  'thomas', 'hockey', 'killer', 'george', 'sexy', 'andrew', 'charlie',
  'donald', 'mustang', 'merlin', 'cookie', 'pepper', 'joshua', 'michael',
  'jennifer', 'jessica', 'matthew', 'daniel', 'welcome1', 'password123',
]);

export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function validatePassword(password) {
  const errors = [];

  if (!password || password.length < 8) {
    errors.push('Le mot de passe doit contenir au moins 8 caractères');
  }

  if (password.length > 128) {
    errors.push('Le mot de passe est trop long');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Le mot de passe doit contenir au moins une majuscule');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Le mot de passe doit contenir au moins une minuscule');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Le mot de passe doit contenir au moins un chiffre');
  }

  const lower = password.toLowerCase();
  for (const word of COMMON_WORDS) {
    if (lower === word || lower.includes(word)) {
      errors.push('Le mot de passe ne doit pas contenir de mots courants');
      break;
    }
  }

  return errors;
}
