import test from 'node:test';import assert from 'node:assert/strict';import {mountRobloxCursorCapture} from '../Public/src/roblox-cursor-capture.mjs';
test('Nova leaves pointer lock and mouse input under Roblox control',()=>{const doc=new Proxy({},{get(){throw Error('Nova must not intercept game input')}});const capture=mountRobloxCursorCapture({doc});assert.doesNotThrow(()=>capture.dispose())});
