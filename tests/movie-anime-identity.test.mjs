import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedAnimeMatch} from '../server/movie-catalog-backup.mjs';
const anime={type:'anime',id:'97940',title:'Black Clover',year:2017,animePlayers:[{provider:'anipm',id:'97940',path:'/ani/black-clover-2121-dwtufi'}]};
const tv={type:'tv',id:73223,title:'Black Clover',year:2017,genres:['Animation','Action']};
test('TMDB Black Clover resolves to verified AniList identity rather than sending a TMDB ID to anime players',()=>{assert.equal(verifiedAnimeMatch(tv,[anime]),anime)});
test('anime matching refuses ambiguous titles, different years, ordinary live action, and unverified providers',()=>{for(const rows of [[{...anime,year:2026}],[{...anime,animePlayers:[]}],[anime,{...anime,id:'123'}]])assert.equal(verifiedAnimeMatch(tv,rows),null);assert.equal(verifiedAnimeMatch({...tv,genres:['Drama']},[anime]),null)});
