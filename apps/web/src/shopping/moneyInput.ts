export function clampMoney(value:string){return value.trim()!==''&&Number.isFinite(Number(value))&&Number(value)<0?'0':value;}

export function cadCents(value:string):number|null{if(!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(value.trim()))return null;const [d,c='']=value.trim().split('.');const result=Number(d)*100+Number(c.padEnd(2,'0'));return Number.isSafeInteger(result)&&result<=2000000000?result:null;}
