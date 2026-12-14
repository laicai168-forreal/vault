const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const source=fs.readFileSync(require('node:path').join(__dirname,'../src/services/pushDestination.ts'),'utf8');
const moduleObject={exports:{}};new Function('exports',ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(moduleObject.exports);
const {pushDestination}=moduleObject.exports;
const valid={notificationId:'11111111-1111-4111-8111-111111111111',partnerUserId:'22222222-2222-4222-8222-222222222222',conversationId:'order:my-conversation',orderId:'33333333-3333-4333-8333-333333333333'};
test('purchase and chat destinations retain identifiers for authorized inbox lookup',()=>{assert.deepEqual(pushDestination(valid),valid);assert.ok(pushDestination({...valid,orderId:undefined}));});
test('arbitrary URLs, missing identities and malformed order IDs cannot navigate',()=>{assert.equal(pushDestination({url:'https://evil.example'}),null);assert.equal(pushDestination({...valid,orderId:'https://evil.example'}),null);assert.equal(pushDestination({...valid,partnerUserId:''}),null);assert.equal(pushDestination({...valid,conversationId:'a'.repeat(251)}),null);});
