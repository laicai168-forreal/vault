import brands from './listingBrands.json';

const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const brandPattern = (aliases: string[]) => new RegExp(`\\b(?:${aliases.map(escapePattern).join('|')})\\b`, 'gi');
export function listingBrands(title: string) {
    return brands.filter(brand => brandPattern(brand.aliases).test(title));
}
export function listingSearchTitle(title: string) {
    return brands.reduce((text, brand) => text.replace(brandPattern(brand.aliases), brand.name), title);
}
export function listingBrandNote(title: string) {
    return listingBrands(title).map(brand => `${brand.name} (also written ${brand.aliases.filter(a => !a.includes('-') && a !== brand.name).join(' / ')})`).join(' · ');
}

export function listingStructuredData(post: import('../types/Showroom').ShowroomPost) {
    const detail = post.selling_details;
    const matches = listingBrands(post.title);
    return {
        '@context': 'https://schema.org', '@type': 'Product', name: post.title,
        description: post.description || post.title,
        url: `https://garajoy.com/marketplace/${post.id}`,
        image: post.images.map(image => image.imageUrl),
        ...(matches.length === 1 ? {brand: {'@type': 'Brand', name: matches[0].name, alternateName: matches[0].aliases.filter(a => !a.includes('-') && a !== matches[0].name)}} : {}),
        ...(detail?.price != null && ['CAD', 'USD'].includes(detail.currency || '') ? {offers: {
            '@type': 'Offer', url: `https://garajoy.com/marketplace/${post.id}`,
            price: String(detail.price), priceCurrency: detail.currency,
            availability: (detail.sellingStatus || detail.selling_status) === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        }} : {}),
    };
}
