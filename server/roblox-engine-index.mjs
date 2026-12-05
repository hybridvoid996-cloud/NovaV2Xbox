import {Buffer} from 'node:buffer';
// Roblox's rbxfsindex v1 stores byte-prefix lengths, UTF-8 path suffixes and sizes.
export function parseRobloxEngineIndex(source){
 const bytes=Buffer.isBuffer(source)?source:Buffer.from(source),header=Buffer.from('rbxfsindex 1\n');
 if(!bytes.subarray(0,header.length).equals(header))throw Error('Unsupported Roblox file index');
 let offset=header.length,previous=Buffer.alloc(0);const rows=[],seen=new Set();
 function field(separator){const end=bytes.indexOf(separator,offset);if(end<0)throw Error('Truncated Roblox file index');const value=bytes.subarray(offset,end);offset=end+1;return value}
 while(offset<bytes.length){const prefixText=field(9).toString(),suffix=field(9),sizeText=field(10).toString();if(!/^\d+$/.test(prefixText)||!/^\d+$/.test(sizeText)||suffix.includes(10))throw Error('Malformed Roblox file index');const prefix=Number(prefixText),size=Number(sizeText);if(!Number.isSafeInteger(prefix)||prefix>previous.length||!Number.isSafeInteger(size)||size<0)throw Error('Invalid Roblox file entry');const full=Buffer.concat([previous.subarray(0,prefix),suffix]),path=new TextDecoder('utf-8',{fatal:true}).decode(full);if(!path.startsWith('/')||path.includes('\\')||path.includes('\0')||path.split('/').some(part=>part==='..'||part==='.')||path.startsWith('//')||seen.has(path))throw Error('Unsafe Roblox asset path');seen.add(path);rows.push({path,size});previous=full}
 return rows;
}
