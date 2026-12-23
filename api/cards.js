import { createCard } from '../src/site.js';

export const POST = (request) => createCard(request, process.env);
