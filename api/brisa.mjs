import {createAPI,settings} from '../src/fuji/identity.js';
const route=createAPI(settings(process.env));
export const GET=route;
export const POST=route;
