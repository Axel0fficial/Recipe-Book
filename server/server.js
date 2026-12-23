const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 4173);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'recipes.json');
const MAX_BODY_BYTES = 25 * 1024 * 1024;
const recipes = new Map();
let writeQueue = Promise.resolve();

async function loadRecipes() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const saved = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
    if (Array.isArray(saved)) saved.forEach(recipe => recipe?.id && recipes.set(recipe.id, recipe));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function persistRecipes() {
  const snapshot = JSON.stringify([...recipes.values()], null, 2);
  writeQueue = writeQueue.catch(() => {}).then(async () => {
    const temporaryFile = `${DATA_FILE}.tmp`;
    await fs.writeFile(temporaryFile, snapshot, 'utf8');
    await fs.rename(temporaryFile, DATA_FILE);
  });
  return writeQueue;
}

function sendJson(response, statusCode, value) {
  const body = JSON.stringify(value);
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('Request body is too large.'), { statusCode: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON.'), { statusCode: 400 });
  }
}

function cleanRecipe(recipe, id) {
  if (!recipe || typeof recipe !== 'object' || !String(recipe.title || '').trim()) {
    throw Object.assign(new Error('A recipe title is required.'), { statusCode: 400 });
  }
  const photos = Array.isArray(recipe.photos)
    ? recipe.photos.filter(photo => typeof photo === 'string' && photo.startsWith('data:image/'))
    : [];
  return {
    id,
    publicId: id,
    title: String(recipe.title).trim().slice(0, 200),
    category: String(recipe.category || 'Other').trim().slice(0, 80) || 'Other',
    servings: Math.max(1, Math.min(1000, Number(recipe.servings) || 1)),
    ingredientsText: String(recipe.ingredientsText || '').slice(0, 100_000),
    stepsText: String(recipe.stepsText || '').slice(0, 100_000),
    notes: String(recipe.notes || '').slice(0, 100_000),
    photos,
    createdAt: String(recipe.createdAt || new Date().toISOString()),
    updatedAt: new Date().toISOString(),
    isPublic: true,
  };
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return response.end();
  }

  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (request.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(response, 200, { status: 'ok', name: 'Recipe Book LAN Library' });
  }

  if (request.method === 'GET' && url.pathname === '/api/recipes') {
    const search = (url.searchParams.get('search') || '').trim().toLocaleLowerCase();
    const category = (url.searchParams.get('category') || '').trim().toLocaleLowerCase();
    const result = [...recipes.values()].filter(recipe => {
      const matchesCategory = !category || recipe.category.toLocaleLowerCase() === category;
      const searchable = `${recipe.title}\n${recipe.category}\n${recipe.ingredientsText}\n${recipe.stepsText}\n${recipe.notes}`.toLocaleLowerCase();
      return matchesCategory && (!search || searchable.includes(search));
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return sendJson(response, 200, { recipes: result });
  }

  const recipeMatch = url.pathname.match(/^\/api\/recipes\/([a-zA-Z0-9_-]{8,120})$/);
  if (recipeMatch && request.method === 'PUT') {
    const id = recipeMatch[1];
    const incoming = await readJson(request);
    const previous = recipes.get(id);
    recipes.set(id, { ...cleanRecipe(incoming, id), createdAt: previous?.createdAt || String(incoming.createdAt || new Date().toISOString()) });
    await persistRecipes();
    return sendJson(response, previous ? 200 : 201, { recipe: recipes.get(id) });
  }
  if (recipeMatch && request.method === 'GET') {
    const recipe = recipes.get(recipeMatch[1]);
    return recipe ? sendJson(response, 200, { recipe }) : sendJson(response, 404, { error: 'Recipe not found.' });
  }
  if (recipeMatch && request.method === 'DELETE') {
    const existed = recipes.delete(recipeMatch[1]);
    if (existed) await persistRecipes();
    return sendJson(response, 200, { deleted: existed });
  }

  return sendJson(response, 404, { error: 'Route not found.' });
});

loadRecipes().then(() => {
  server.listen(PORT, HOST, () => {
    console.log(`Recipe Book LAN Library listening on http://localhost:${PORT}`);
    console.log('On another device, use this PC\'s LAN IP address in the app.');
  });
}).catch(error => {
  console.error('Could not load the recipe library:', error);
  process.exitCode = 1;
});

server.on('clientError', (_error, socket) => socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));
server.on('error', error => {
  console.error('Recipe server error:', error.message);
  process.exitCode = 1;
});
