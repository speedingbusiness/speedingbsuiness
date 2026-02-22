// db.js - REPLACES firebase-config.js for Shop and Home frontends
// Simply fetches the statically hosted JSON files.

const FALLBACK_CATS = [{ "id": "cat-all", "name": "All Products" }];
const FALLBACK_PRODS = [
  { "id": "prod-1", "title": "Neon Speedster Helmet", "price": 149.99, "description": "Aerodynamic and glowing with neon accents.", "image": "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80", "media": ["https://images.unsplash.com/photo-1558981806-ec527fa84c39?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80"], "categories": ["cat-all"] },
  { "id": "prod-2", "title": "Cyberpunk Leather Jacket", "price": 299.00, "description": "Highly durable leather with sleek neon lines.", "image": "https://images.unsplash.com/photo-1520975954732-57dd22299614?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80", "media": [], "categories": ["cat-all"] },
  { "id": "prod-3", "title": "Turbo Boost Sneakers", "price": 89.50, "description": "Lightweight sneakers designed for maximum grip.", "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80", "media": [], "categories": ["cat-all"] }
];

class HeadlessDB {
    constructor() {
        // We use relative paths. 
        const inHome = window.location.pathname.includes('/home/');
        this.basePath = inHome ? '../shop/' : './';
    }

    async getProducts() {
        if(window.location.protocol === 'file:') return FALLBACK_PRODS;
        try {
            const res = await fetch(`${this.basePath}products.json?t=${Date.now()}`);
            if(!res.ok) return FALLBACK_PRODS;
            return await res.json();
        } catch (e) {
            console.error('Error fetching products', e);
            return FALLBACK_PRODS;
        }
    }

    async getCategories() {
        if(window.location.protocol === 'file:') return FALLBACK_CATS;
        try {
            const res = await fetch(`${this.basePath}categories.json?t=${Date.now()}`);
            if(!res.ok) return FALLBACK_CATS;
            return await res.json();
        } catch (e) {
            console.error('Error fetching categories', e);
            return FALLBACK_CATS;
        }
    }

    async setProducts() { throw new Error('Cannot write from frontend client.'); }
    async setCategories() { throw new Error('Cannot write from frontend client.'); }
}

const DB = new HeadlessDB();
