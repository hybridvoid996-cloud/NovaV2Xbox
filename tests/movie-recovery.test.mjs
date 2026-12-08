import test from 'node:test';import assert from 'node:assert/strict';import {createMovieRecovery} from '../Public/src/movie-recovery.mjs';
import {movieStartupTiming} from '../Public/src/movie-startup-timing.mjs';
const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve()};
test('anime gets its provider startup budget without changing ordinary movie waits',()=>{
 assert.deepEqual(movieStartupTiming({type:'movie'},'https://cno.to/watch/1'),{idle:14000,total:40000});
 assert.deepEqual(movieStartupTiming({type:'anime'},'https://anipm.pk/anime/example'),{idle:60000,total:180000});
 assert.deepEqual(movieStartupTiming({type:'anime'},'https://hianime.ms/watch-example'),{idle:45000,total:120000});
});
function clock(){let at=0,id=0;const tasks=new Map();return {schedule(fn,delay){tasks.set(++id,{fn,at:at+delay});return id},cancel(id){tasks.delete(id)},advance(ms){const end=at+ms;for(;;){const entry=[...tasks].sort((a,b)=>a[1].at-b[1].at).find(([,task])=>task.at<=end);if(!entry)break;at=entry[1].at;tasks.delete(entry[0]);entry[1].fn()}at=end}}}
test('a slow first player reconnects automatically, and loaded playback never restarts',async()=>{const c=clock(),launches=[],states=[];let disposed=0;const player=createMovieRecovery({...c,launch:args=>{launches.push(args);return ()=>disposed++},onState:s=>states.push(s)});player.start();await flush();c.advance(25000);assert.equal(disposed,1);assert.equal(states.at(-1),'reconnecting');c.advance(1000);await flush();assert.equal(launches.length,2);launches[0].ready();assert.equal(states.at(-1),'loading');launches[1].ready();assert.equal(states.at(-1),'ready');c.advance(100000);await flush();assert.equal(launches.length,2);player.stop();assert.equal(disposed,2)});
test('repeated connection failures stop after three attempts',async()=>{const c=clock(),states=[];let calls=0;const player=createMovieRecovery({...c,launch:()=>{calls++;throw Error('offline')},onState:s=>states.push(s)});player.start();await flush();c.advance(1000);await flush();c.advance(2000);await flush();assert.equal(calls,3);assert.equal(states.at(-1),'error');c.advance(100000);await flush();assert.equal(calls,3)});
test('leaving during a connection disposes its late frame and cancels pending retries',async()=>{const c=clock();let resolve,disposed=0,calls=0;const player=createMovieRecovery({...c,launch:()=>{calls++;return new Promise(r=>resolve=r)},onState(){}});player.start();await flush();player.stop();resolve(()=>disposed++);await flush();assert.equal(disposed,1);c.advance(100000);await flush();assert.equal(calls,1)});

test('a confirmed lost player can reconnect after readiness, while ordinary late request failures do not interrupt it',async()=>{const c=clock(),launches=[],states=[];const player=createMovieRecovery({...c,launch:args=>launches.push(args)&&(()=>{}),onState:s=>states.push(s)});player.start();await flush();launches[0].ready();launches[0].fail();c.advance(50000);await flush();assert.equal(launches.length,1);launches[0].lost();c.advance(1000);await flush();assert.equal(launches.length,2);assert.equal(states.at(-1),'loading');player.stop()});

test('useful startup progress keeps a slow laptop player alive, with a bounded total wait',async()=>{
 const c=clock(),launches=[],states=[];
 const player=createMovieRecovery({...c,launch:args=>{launches.push(args)},onState:s=>states.push(s)});
 player.start();await flush();
 c.advance(20000);launches[0].progress();c.advance(20000);launches[0].progress();
 assert.equal(launches.length,1);assert.equal(states.at(-1),'loading');
 c.advance(20000);assert.equal(states.at(-1),'reconnecting');
 c.advance(1000);await flush();assert.equal(launches.length,2);player.stop();
});

test('an interactive hint cannot disable the total startup deadline',async()=>{const c=clock(),launches=[],states=[];const player=createMovieRecovery({...c,launch:args=>{launches.push(args)},onState:s=>states.push(s)});player.start();await flush();launches[0].hold();launches[0].progress();c.advance(59000);await flush();assert.equal(launches.length,1);assert.equal(states.at(-1),'interactive');c.advance(1000);assert.equal(states.at(-1),'reconnecting');c.advance(1000);await flush();assert.equal(launches.length,2);launches[1].ready();c.advance(200000);assert.equal(states.at(-1),'ready');player.stop()});

test('an explicit Play button waits for the user, then re-arms bounded startup',async()=>{
 const c=clock(),launches=[],states=[],player=createMovieRecovery({...c,launch:args=>{launches.push(args)},onState:s=>states.push(s)});
 player.start();await flush();launches[0].hold({awaitingUser:true});c.advance(300000);await flush();assert.equal(launches.length,1);assert.equal(states.at(-1),'interactive');
 launches[0].resume();c.advance(25000);assert.equal(states.at(-1),'reconnecting');c.advance(1000);await flush();assert.equal(launches.length,2);player.stop();
});

test('switching sources invalidates old loss callbacks and disposes the old player once',async()=>{
 const c=clock(),sessions=[],states=[],disposed=[];
 const player=createMovieRecovery({...c,launch:session=>{sessions.push(session);const index=sessions.length;return ()=>disposed.push(index)},onState:state=>states.push(state)});
 player.start();await flush();sessions[0].ready();player.start();await flush();
 sessions[0].lost();sessions[0].fail();sessions[0].ready();sessions[0].progress();
 assert.equal(sessions.length,2);assert.deepEqual(disposed,[1]);assert.equal(states.at(-1),'loading');
 sessions[1].ready();c.advance(100000);await flush();assert.equal(sessions.length,2);assert.equal(states.at(-1),'ready');player.stop();assert.deepEqual(disposed,[1,2]);
});
test('provider-specific startup waits are evaluated separately for every attempt',async()=>{
 const c=clock(),sessions=[],states=[];
 const player=createMovieRecovery({...c,timeout:attempt=>attempt===1?60000:45000,maxStartup:()=>180000,retryDelay:()=>0,launch:args=>{sessions.push(args)},onState:state=>states.push(state)});
 player.start();await flush();c.advance(14000);assert.equal(states.at(-1),'loading');c.advance(45999);assert.equal(sessions.length,1);c.advance(1);await flush();assert.equal(sessions.length,2);c.advance(44999);assert.equal(sessions.length,2);c.advance(1);await flush();assert.equal(sessions.length,3);player.stop();
});
