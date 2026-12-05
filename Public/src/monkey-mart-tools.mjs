import {requireHackAccess} from './hack-access.js?v=20261201-monkey1';
import {mountMonkeyMartTools} from './monkey-mart-tools-view.mjs?v=20261201-reopen2';
if(await requireHackAccess('monkey-mart'))mountMonkeyMartTools(()=>requireHackAccess('monkey-mart'));
