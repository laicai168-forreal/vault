import {listingSearchTitle, listingBrands, listingBrandNote} from './listingSeo';
test.each([
 ['minigt Porsche GT3','MINI GT Porsche GT3'], ['MINI GT Porsche GT3','MINI GT Porsche GT3'],
 ['tw Porsche RWB','Tarmac Works Porsche RWB'], ['tarmacworks Porsche','Tarmac Works Porsche'],
 ['tarmac works GT3','Tarmac Works GT3'], ['inno 64 Nissan','INNO64 Nissan'], ['inno64 Nissan','INNO64 Nissan'],
])('normalizes known brand spelling %s', (title, expected) => expect(listingSearchTitle(title)).toBe(expected));
test('does not infer TW from unrelated word fragments or add brands to generic titles', () => {
 expect(listingBrands('Hot Wheels two cars between collections')).toHaveLength(0);
 expect(listingSearchTitle('Porsche GT3')).toBe('Porsche GT3');
 expect(listingBrandNote('MINIGT Porsche')).toContain('MINIGT');
});
