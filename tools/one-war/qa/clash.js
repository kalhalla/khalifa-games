// Lists names declared twice at the top level of the built page. Needs acorn on NODE_PATH.
const a=require('acorn'),s=require('fs').readFileSync(__dirname+'/../../../one-war/index.html','utf8'),js=s.match(/<script>([\s\S]*)<\/script>/)[1],n={};
for(const x of a.parse(js,{ecmaVersion:2022}).body)if(x.type==='FunctionDeclaration')n[x.id.name]=(n[x.id.name]||0)+1;else if(x.type==='VariableDeclaration')for(const d of x.declarations)n[d.id.name]=(n[d.id.name]||0)+1;
const d=Object.keys(n).filter(k=>n[k]>1);console.log(d.length?'DECLARED TWICE: '+d:'no clashes in '+Object.keys(n).length+' names');process.exitCode=d.length?1:0;
