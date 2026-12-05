import {mountMovieSports} from './movie-sports.mjs';
export function mountMovieSportsHub(host,request,{onLiveTv=()=>{}}={}){return mountMovieSports(host,request,{onLiveTv})}
