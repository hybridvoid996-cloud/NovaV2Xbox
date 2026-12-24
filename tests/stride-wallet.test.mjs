import test from "node:test";
import assert from "node:assert/strict";
import {balance,owns,purchase} from "../Public/stride/wallet.mjs";

const catalog=new Map([["starter",{price:0}],["outfit",{price:800}],["axe",{price:400}],["pack",{price:250}]]);
test("each recorded elimination earns 50 and a purchase preserves career stats",()=>{
 const stats={kills:30,matches:5,deaths:2};
 assert.equal(balance(catalog,stats.kills),1500);
 assert.equal(balance(catalog,stats.kills+1),1550);
 const a=purchase(catalog,stats,"outfit");
 const b=purchase(catalog,a,"axe");
 const c=purchase(catalog,b,"pack");
 assert.deepEqual(c,{...stats,owned:{outfit:true,axe:true,pack:true}});
 assert.equal(balance(catalog,c.kills,c.owned),50);
 assert.equal(stats.owned,undefined);
});
test("reject missing, repeat, free and unaffordable purchases",()=>{
 const stats={kills:8,owned:{pack:true}};
 for(const id of ["fake","starter","pack","axe","outfit"])
   assert.equal(purchase(catalog,stats,id),undefined);
 assert.equal(purchase(catalog,null,"axe"),undefined);
 const exact=purchase(catalog,{kills:8},"axe");
 assert.equal(balance(catalog,exact.kills,exact.owned),0);
});
test("buying an item unlocks its styles, which cannot be bought on their own",()=>{
 const shop=new Map([["hero",{price:5000}],["hero-red",{price:null,base:"hero"}],["boss-red",{price:null,base:"boss"}]]);
 const rich={kills:100};
 assert.equal(owns(shop,{},"hero-red"),false);
 assert.equal(purchase(shop,rich,"hero-red"),undefined);
 assert.equal(purchase(shop,{kills:99},"hero"),undefined);
 const after=purchase(shop,rich,"hero");
 assert.equal(balance(shop,after.kills,after.owned),0);
 assert.ok(owns(shop,after.owned,"hero")&&owns(shop,after.owned,"hero-red"));
 assert.equal(owns(shop,after.owned,"boss-red"),false);
});
