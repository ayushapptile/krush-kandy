// SecureStore has no web implementation; localStorage is the best available and is not encrypted.
export const SecureStorage = {
  get: async (key: string) => localStorage.getItem(key),
  set: async (key: string, value: string) => localStorage.setItem(key, value),
  remove: async (key: string) => localStorage.removeItem(key),
};

export const AuthTokenKey = 'auth.token';
