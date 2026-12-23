import { Recipe } from './recipeTypes';

function baseUrl(serverUrl: string): string {
  return serverUrl.trim().replace(/\/+$/, '');
}

async function requestJson<T>(serverUrl: string, path: string, init?: RequestInit): Promise<T> {
  const base = baseUrl(serverUrl);
  if (!/^https?:\/\//i.test(base)) throw new Error('Enter a server address starting with http://');
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Server returned HTTP ${response.status}.`);
  return payload as T;
}

export async function checkRecipeServer(serverUrl: string): Promise<void> {
  await requestJson<{ status: string }>(serverUrl, '/api/health');
}

export async function browsePublicRecipes(serverUrl: string, search = ''): Promise<Recipe[]> {
  const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  const result = await requestJson<{ recipes: Recipe[] }>(serverUrl, `/api/recipes${query}`);
  return result.recipes;
}

export async function publishRecipe(serverUrl: string, recipe: Recipe): Promise<void> {
  if (!recipe.publicId) throw new Error('This public recipe is missing its server ID. Save it again, then sync.');
  const shareableRecipe: Recipe = {
    ...recipe,
    id: recipe.publicId,
    photos: recipe.photos.filter(photo => photo.startsWith('data:image/')),
    isPublic: true,
  };
  await requestJson(serverUrl, `/api/recipes/${encodeURIComponent(recipe.publicId)}`, {
    method: 'PUT', body: JSON.stringify(shareableRecipe),
  });
}

export async function unpublishRecipe(serverUrl: string, publicId: string): Promise<void> {
  await requestJson(serverUrl, `/api/recipes/${encodeURIComponent(publicId)}`, { method: 'DELETE' });
}
