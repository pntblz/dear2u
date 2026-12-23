import { checkName } from '../../src/site.js';

export const GET = (request) => checkName(request, process.env);
