// Famille FICTIVE (aucune donnée réelle) : 5 générations, ~45 personnes.
const noms=["Martin","Bernard","Dubois","Moreau","Laurent"];
const pre=[["Jean","Marie"],["Paul","Anne"],["Louis","Rose"],["Pierre","Jeanne"],["Marc","Claire"],["Luc","Julie"]];
let P={},n=0;
function mk(prenom,nom,sexe,an,pere,mere,vivant){const id="p"+(++n);P[id]={id,prenom,nom,sexe,vivant:vivant!==false,naissance:{date:String(an),lieu:an%2?"Monaco":"Lyon"},pere:pere||"",mere:mere||"",conjoints:[],infos:[],photos:[],documents:[]};if(vivant===false)P[id].deces={date:String(an+70),lieu:"Nice"};return id;}
function couple(a,b){P[a].conjoints.push(b);P[b].conjoints.push(a);}
let gen=[];
let a=mk("Joseph","Martin","M",1880,"","",false),b=mk("Marie","Dubois","F",1884,"","",false);couple(a,b);gen=[[a,b]];
for(let g=1;g<5;g++){let next=[];gen.forEach((c,i)=>{for(let k=0;k<(g<4?2:1);k++){const s=(k%2)?"F":"M";const an=1880+g*28+k*2+i;const kid=mk(pre[(g+k+i)%6][s==="M"?0:1],noms[(i+g)%5],s,an,c[0],c[1],g>=3);const sp=mk(pre[(g+k+i+1)%6][s==="M"?1:0],noms[(i+g+2)%5],s==="M"?"F":"M",an+1,"","",g>=3);couple(kid,sp);next.push([s==="M"?kid:sp,s==="M"?sp:kid]);}});gen=next;}
module.exports={persons:P,meta:{updatedAt:Date.now()}};
