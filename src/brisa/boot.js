// Solo para el emulador del navegador. Las bibliotecas no reciben acceso a una billetera.
import { Buffer } from 'buffer';
import process from 'process';
const global = globalThis;
export {Buffer, process, global};
