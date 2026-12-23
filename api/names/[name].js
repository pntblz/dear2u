import { checkName } from '../../src/site.js';

export const GET = (request) => checkName(new Request(new URL(request.url).origin + new URL(request.url).pathname), process.env);
