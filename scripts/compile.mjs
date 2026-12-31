import fs from 'node:fs';
import path from 'node:path';
import solc from 'solc';
export function compile() {
  const file='BrisaPrueba.sol';
  const input={language:'Solidity',sources:{[file]:{content:fs.readFileSync('contracts/'+file,'utf8')}},
    settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  function load(id){
    if(!id.startsWith('@openzeppelin/contracts/')||id.includes('..'))return {error:'Importación no declarada'};
    return {contents:fs.readFileSync(path.join('node_modules',id),'utf8')};
  }
  const result=JSON.parse(solc.compile(JSON.stringify(input),{import:load}));
  for(const problem of result.errors||[])if(problem.severity==='error')throw Error(problem.formattedMessage);
  return result.contracts[file].BrisaPrueba;
}
