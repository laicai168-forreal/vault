const prefixes:Record<string,string>={AB:'T',BC:'V',MB:'R',NB:'E',NL:'A',NS:'B',NT:'X',NU:'X',ON:'KLMNP',PE:'C',QC:'GHJ',SK:'S',YT:'Y'};
export function normalizePostal(value:string){const code=value.replace(/\s/g,'').toUpperCase();return code.length===6?code.slice(0,3)+' '+code.slice(3):code;}
export function postalError(postal:string,province:string){
    const code=postal.replace(/\s/g,'').toUpperCase();
    if(!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(code))return 'Enter a valid Canadian postal code, for example V6B 1A1.';
    if(!prefixes[province])return 'Choose a province or territory.';
    return prefixes[province].includes(code[0])?'':'This postal code does not match the selected province or territory.';
}
export function provinceFromPostal(postal:string){const first=postal.trim().toUpperCase()[0];return Object.keys(prefixes).filter(p=>prefixes[p].includes(first));}
