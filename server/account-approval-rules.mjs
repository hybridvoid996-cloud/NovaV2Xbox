export function applyAccountApprovalRules(source){
 const output=structuredClone(source),root=output.rules||output;
 const gate="auth != null && (root.child('novaControl/accountApprovalPolicy/enabled').val() != true || root.child('novaChatV2/roles/' + auth.uid).val() === 'owner' || root.child('novaControl/accountApprovals/' + auth.uid + '/status').val() === 'approved')";
 const walk=node=>{if(!node||typeof node!=='object')return;for(const [key,value]of Object.entries(node)){if(['.read','.write'].includes(key)&&value!==false){if(typeof value==='string'&&value.includes('accountApprovalPolicy/enabled'))continue;node[key]=`(${String(value)}) && (${gate})`}else if(!key.startsWith('.'))walk(value)}};
 if(root.novaChatV2)walk(root.novaChatV2);
 return output;
}
