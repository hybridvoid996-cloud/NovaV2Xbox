export async function finishRecoveredSession(user,{auth,profile,activate,cache,navigate}){
 await auth.authStateReady();
 if(!user||user.isAnonymous||auth.currentUser?.uid!==user.uid)throw Error('Your recovered sign-in changed. Please retry in this room.');
 await user.getIdToken();
 const result=await profile();
 if(result.uid!==user.uid||!result.account)throw Error('Nova could not confirm the recovered account. Please retry.');
 if(result.account.onboardingComplete)await activate(user);
 if(auth.currentUser?.uid!==user.uid)throw Error('Your signed-in account changed. Please retry.');
 cache(user);
 navigate(result.account.onboardingComplete?'/home.html':'/account.html?recovered=1');
}
