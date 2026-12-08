export function pollOptions(value){
 const rows=(Array.isArray(value)?value:String(value||'').replace(/\\n/g,'\n').split(/\r?\n/)).map(v=>String(v).trim()).filter(Boolean);
 if(rows.length<2||rows.length>8)throw Error('Add between 2 and 8 answers. Put each answer in its own box.');
 const long=rows.findIndex(v=>v.length>80);if(long>=0)throw Error('Answer '+(long+1)+' is too long. Use 80 characters or fewer.');
 if(new Set(rows.map(v=>v.toLocaleLowerCase())).size!==rows.length)throw Error('Each answer needs to be different.');
 return rows;
}
